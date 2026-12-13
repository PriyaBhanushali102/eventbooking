import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getApiError } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import AdminEventForm from '../components/AdminEventForm.jsx';

const categories = ['concert', 'conference', 'sports', 'theatre'];
const eventDateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const emptyFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

function formatDate(value) {
  return eventDateFormatter.format(new Date(value));
}

export default function EventsPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookingIds, setBookingIds] = useState(() => new Set());
  const [quantities, setQuantities] = useState({});
  const [now, setNow] = useState(Date.now());
  const [showEventForm, setShowEventForm] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [adminBusyIds, setAdminBusyIds] = useState(() => new Set());
  const [seatCounts, setSeatCounts] = useState({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = Object.fromEntries(
      Object.entries(appliedFilters).filter(([, value]) => value !== ''),
    );
    const endpoint = Object.keys(params).length ? '/events/search' : '/events';

    api.get(endpoint, { params })
      .then(({ data }) => {
        if (active) setEvents(data.data || []);
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Unable to load events.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedFilters]);

  useEffect(() => {
    const nextStart = events.reduce((nearest, event) => {
      const eventTime = Date.parse(event.dateTime);
      return eventTime > now && (nearest === null || eventTime < nearest)
        ? eventTime
        : nearest;
    }, null);

    if (nextStart === null) return undefined;

    const delay = Math.min(Math.max(0, nextStart - Date.now() + 1), 2_147_000_000);
    const timer = window.setTimeout(() => setNow(Date.now()), delay);
    return () => window.clearTimeout(timer);
  }, [events, now]);

  const submitFilters = (event) => {
    event.preventDefault();
    const minPrice = filters.minPrice === '' ? null : Number(filters.minPrice);
    const maxPrice = filters.maxPrice === '' ? null : Number(filters.maxPrice);

    if (
      (minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0)) ||
      (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0)) ||
      (minPrice !== null && maxPrice !== null && minPrice > maxPrice)
    ) {
      setError('Enter a valid price range with the minimum no greater than the maximum.');
      return;
    }

    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      setError('The end date must be on or after the start date.');
      return;
    }

    setError('');
    setAppliedFilters({ ...filters });
  };

  const resetFilters = () => {
    setFilters(emptyFilters);
    setAppliedFilters({});
  };

  const setFilter = (field) => (event) => {
    setFilters((current) => ({ ...current, [field]: event.target.value }));
  };

  const bookEvent = async (event) => {
    if (bookingIds.has(event._id)) return;
    setNotice('');
    setError('');
    if (new Date(event.dateTime).getTime() <= Date.now()) {
      setError('This event has already started and can no longer be booked.');
      return;
    }
    setBookingIds((current) => new Set(current).add(event._id));
    const tickets = Number(quantities[event._id] || 1);

    try {
      await api.post(`/events/${event._id}/book`, { tickets });
      setEvents((currentEvents) =>
        currentEvents.map((item) =>
          item._id === event._id
            ? { ...item, seatsAvailable: item.seatsAvailable - tickets }
            : item,
        ),
      );
      setNotice(`${tickets} ${tickets === 1 ? 'ticket is' : 'tickets are'} booked for ${event.name}.`);
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to book this event.'));
    } finally {
      setBookingIds((current) => {
        const next = new Set(current);
        next.delete(event._id);
        return next;
      });
    }
  };

  const saveEvent = async (eventData) => {
    setSavingEvent(true);
    setError('');
    try {
      await api.post('/events', eventData);
      setNotice('Event created successfully.');
      setShowEventForm(false);
      setAppliedFilters((current) => ({ ...current }));
    } catch (requestError) {
      throw new Error(getApiError(requestError, 'Unable to save this event.'));
    } finally {
      setSavingEvent(false);
    }
  };

  const deleteEvent = async (event) => {
    if (adminBusyIds.has(event._id)) return;
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return;
    setAdminBusyIds((current) => new Set(current).add(event._id));
    setError('');
    try {
      await api.delete(`/events/${event._id}`);
      setEvents((current) => current.filter((item) => item._id !== event._id));
      setNotice(`${event.name} was deleted.`);
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to delete this event.'));
    } finally {
      setAdminBusyIds((current) => {
        const next = new Set(current);
        next.delete(event._id);
        return next;
      });
    }
  };

  const addSeats = async (event) => {
    if (adminBusyIds.has(event._id)) return;
    const seats = Number(seatCounts[event._id]);
    if (!Number.isInteger(seats) || seats <= 0) {
      setError('Enter a positive whole number of seats to add.');
      return;
    }
    setAdminBusyIds((current) => new Set(current).add(event._id));
    setError('');
    try {
      const { data } = await api.post(`/events/${event._id}/add-seats`, { seats });
      setEvents((current) => current.map((item) => item._id === event._id ? data.data : item));
      setSeatCounts((current) => ({ ...current, [event._id]: '' }));
      setNotice(`${seats} seats added to ${event.name}.`);
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to add seats.'));
    } finally {
      setAdminBusyIds((current) => {
        const next = new Set(current);
        next.delete(event._id);
        return next;
      });
    }
  };

  const openEditForm = (event) => {
    navigate(`/admin/events/${event._id}/edit`, { state: { event } });
  };

  const closeEventForm = () => {
    setShowEventForm(false);
  };

  const openCreateForm = () => setShowEventForm(true);

  return (
    <>
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-[#38204d] text-white">
        <div aria-hidden="true" className="absolute -left-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-[#ff8067]/20 blur-[100px]" />
        <div aria-hidden="true" className="absolute -right-20 top-8 h-[30rem] w-[30rem] rounded-full bg-[#ffb45e]/20 blur-[110px]" />
        <div className="relative mx-auto grid min-h-[620px] max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-20 md:grid-cols-[1.15fr_.85fr] lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-white/85">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#ff8067]" />
              Discover something memorable
            </p>
            <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Make plans worth
              <span className="block text-[#ff9b7a]">looking forward to.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/70 sm:text-lg sm:leading-8">
              Find live music, local experiences, and the moments you&apos;ll talk about long after.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a href="#events" className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 font-semibold text-white shadow-lg shadow-indigo-950/35 transition hover:-translate-y-0.5 hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ff9b7a]/60">
                Explore events
              </a>
              <span className="text-sm text-white/65">Discover / Book / Enjoy</span>
            </div>
          </div>

          <div aria-hidden="true" className="relative mx-auto hidden w-full max-w-md md:block">
            <div className="absolute -right-5 -top-5 h-24 w-24 rounded-3xl border border-white/15 bg-white/5" />
            <div className="absolute -bottom-6 -left-7 h-28 w-28 rounded-full border border-[#ffb45e]/30" />
            <div className="relative rounded-[2rem] border border-white/20 bg-white/10 p-3 shadow-2xl shadow-indigo-950/40 backdrop-blur-xl">
              <div className="relative isolate flex min-h-[340px] flex-col overflow-hidden rounded-[1.5rem] p-6">
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    backgroundImage: 'radial-gradient(circle at 20% 27%, rgba(255, 128, 103, .85), transparent 5%), radial-gradient(circle at 79% 20%, rgba(255, 190, 110, .9), transparent 6%), radial-gradient(ellipse at 55% 43%, rgba(239, 96, 142, .25), transparent 32%), linear-gradient(112deg, transparent 34%, rgba(255, 143, 111, .14) 49%, transparent 62%), linear-gradient(68deg, transparent 32%, rgba(255, 191, 117, .12) 48%, transparent 62%), linear-gradient(155deg, #432451, #17101f 88%)',
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#15101e]/95 via-[#15101e]/15 to-transparent" />
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex h-24 items-end justify-around px-3">
                  {[38, 52, 43, 61, 47, 56, 40, 58, 45, 54].map((height, index) => (
                    <span key={index} className="flex w-5 flex-col items-center" style={{ height: `${height}px` }}>
                      <span className="h-3 w-3 rounded-full bg-[#100a17]" />
                      <span className="w-full flex-1 rounded-t-full bg-[#100a17]" />
                    </span>
                  ))}
                </div>
                <div className="relative flex items-start justify-between">
                  <span className="rounded-full border border-white/15 bg-white/15 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider backdrop-blur">Your next plan</span>
                  <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/15 text-sm font-bold backdrop-blur">F</span>
                </div>
                <div className="relative mt-auto pt-16">
                  <p className="text-sm font-medium text-white/75">A night to remember</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight">Starts with a ticket.</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-4">
                <div>
                  <p className="text-sm font-semibold">Find your crowd</p>
                  <p className="mt-1 text-xs text-white/65">Something for every kind of night</p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-600 text-xs font-bold text-white">GO</span>
              </div>
              <span className="absolute -bottom-3 -right-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/25 bg-white/15 shadow-lg backdrop-blur">
                <svg aria-hidden="true" className="h-6 w-6 text-[#ffd3a0]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="m12 1.5 2.7 7.8 7.8 2.7-7.8 2.7-2.7 7.8-2.7-7.8-7.8-2.7 7.8-2.7L12 1.5Z" />
                </svg>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="events" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        {isAdmin && (
          <section id="admin-tools" className="mb-12 rounded-2xl border border-indigo-200 bg-gradient-to-br from-slate-100 to-slate-50 p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">Event management</p>
                <h2 className="mt-1 text-xl font-bold text-slate-950">Admin tools</h2>
                <p className="mt-1 text-sm text-slate-600">Create events and manage the lineup.</p>
              </div>
              <button
                type="button"
                onClick={showEventForm ? closeEventForm : openCreateForm}
                aria-expanded={showEventForm}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-800/50"
              >
                <span aria-hidden="true" className="text-lg leading-none">{showEventForm ? '-' : '+'}</span>
                {showEventForm ? 'Close form' : 'Add event'}
              </button>
            </div>
            {showEventForm && (
              <AdminEventForm
                key="new-event"
                onSave={saveEvent}
                onCancel={closeEventForm}
                saving={savingEvent}
              />
            )}
          </section>
        )}

        <div className="mb-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">The lineup</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Upcoming events</h2>
              <p className="mt-2 text-sm text-slate-600">Explore what&apos;s happening and find a date worth saving.</p>
            </div>
            {!loading && (
              <span className="w-fit rounded-full border border-slate-200 bg-slate-100 px-3.5 py-1.5 text-sm font-medium text-slate-600">
                {events.length} {events.length === 1 ? 'event' : 'events'}
              </span>
            )}
          </div>

          <form onSubmit={submitFilters} className="mt-6 rounded-2xl border border-slate-200 bg-slate-100 p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-slate-900">Find your event</h3>
                <p className="mt-1 text-xs text-slate-500">Narrow the lineup by name, place, date, or price.</p>
              </div>
              {Object.values(appliedFilters).some(Boolean) && (
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">Filters applied</span>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label htmlFor="event-filter-name" className="form-label">
                Event name
                <input
                  id="event-filter-name"
                  className="form-input"
                  value={filters.name}
                  onChange={setFilter('name')}
                  placeholder="Try 'concert'"
                />
              </label>
              <label htmlFor="event-filter-venue" className="form-label">
                Venue
                <input
                  id="event-filter-venue"
                  className="form-input"
                  value={filters.venue}
                  onChange={setFilter('venue')}
                  placeholder="City or venue"
                />
              </label>
              <label htmlFor="event-filter-category" className="form-label">
                Category
                <select id="event-filter-category" className="form-input" value={filters.category} onChange={setFilter('category')}>
                  <option value="">All categories</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor="event-filter-from" className="form-label">
                From
                <input id="event-filter-from" className="form-input" type="date" value={filters.startDate} onChange={setFilter('startDate')} />
              </label>
              <label htmlFor="event-filter-to" className="form-label">
                To
                <input
                  id="event-filter-to"
                  className="form-input"
                  type="date"
                  min={filters.startDate || undefined}
                  value={filters.endDate}
                  onChange={setFilter('endDate')}
                />
              </label>
              <label htmlFor="event-filter-min-price" className="form-label">
                Min price
                <div className="relative">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-500">$</span>
                  <input
                    id="event-filter-min-price"
                    className="form-input pl-8"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Any"
                    value={filters.minPrice}
                    onChange={setFilter('minPrice')}
                  />
                </div>
              </label>
              <label htmlFor="event-filter-max-price" className="form-label">
                Max price
                <div className="relative">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-500">$</span>
                  <input
                    id="event-filter-max-price"
                    className="form-input pl-8"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Any"
                    value={filters.maxPrice}
                    onChange={setFilter('maxPrice')}
                  />
                </div>
              </label>
              <div className="flex items-end gap-3">
                <button type="submit" className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-800/50">
                  Search events
                </button>
                <button type="button" onClick={resetFilters} className="min-h-12 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200">
                  Reset
                </button>
              </div>
            </div>
          </form>
        </div>

        {notice && (
          <div role="status" className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span aria-hidden="true" className="mt-0.5 font-bold">OK</span>
            <p>{notice}</p>
          </div>
        )}
        {error && (
          <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span aria-hidden="true" className="mt-0.5 font-bold">!</span>
            <p>{error}</p>
          </div>
        )}

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading events">
            {[0, 1, 2].map((item) => (
              <div key={item} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                <div className="h-40 animate-pulse bg-gradient-to-br from-indigo-100 to-slate-200" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                  <div className="h-6 w-3/4 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
                  <div className="mt-6 h-10 animate-pulse rounded-lg bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-100 px-6 py-16 text-center shadow-sm sm:py-20">
            <span aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-2xl text-indigo-600">
              {Object.values(appliedFilters).some(Boolean) ? 'FILTER' : 'EVENT'}
            </span>
            <h3 className="mt-5 text-xl font-bold text-slate-900">
              {Object.values(appliedFilters).some(Boolean) ? 'No events match those filters' : 'Nothing on the calendar just yet'}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {Object.values(appliedFilters).some(Boolean)
                ? 'Try widening your date or price range, or clear the filters to see all upcoming events.'
                : "We're getting the next experiences ready. Check back soon to see what's coming up."}
            </p>
            {Object.values(appliedFilters).some(Boolean) && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-800/50"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const isPast = new Date(event.dateTime).getTime() <= now;
              const quantity = Number(quantities[event._id] || 1);
              const isBusy = bookingIds.has(event._id);
              const isSoldOut = event.seatsAvailable === 0;
              return (
                <article key={event._id} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-400 hover:shadow-xl hover:shadow-indigo-950/10">
                  <div className="relative flex h-44 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#3b164c] via-[#762d78] to-[#bd4d89] p-5 text-white">
                    <div aria-hidden="true" className="absolute -right-8 -top-10 h-40 w-40 rounded-full border-[24px] border-white/10 transition-transform duration-300 group-hover:scale-110" />
                    <div className="relative flex items-center justify-between gap-3">
                      <span className="rounded-full border border-white/20 bg-indigo-950/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] backdrop-blur">
                        {event.eventCode}
                      </span>
                      {isSoldOut ? (
                        <span className="rounded-full bg-slate-950/25 px-3 py-1.5 text-xs font-semibold backdrop-blur">Sold out</span>
                      ) : (
                        <span className="rounded-full bg-emerald-400/20 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                          {event.seatsAvailable} left
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <span className="inline-flex rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold capitalize backdrop-blur">
                        {event.category}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <p className="text-sm font-semibold text-indigo-800">{formatDate(event.dateTime)}</p>
                    <h3 className="mt-2 text-xl font-bold leading-snug text-slate-950 transition group-hover:text-indigo-900">
                      {event.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{event.artist}</p>
                    <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                      <span className="sr-only">Venue: </span>
                      {event.venue}
                    </p>

                    <div className="mt-auto border-t border-slate-100 pt-5">
                      <div>
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Ticket price</p>
                          <p className="mt-1 text-xl font-bold tracking-tight text-slate-950">
                            ${Number(event.ticketPrice).toFixed(2)}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between gap-3">
                          {token ? (
                            <>
                              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
                                <button
                                  type="button"
                                  aria-label={`Decrease tickets for ${event.name}`}
                                  disabled={isSoldOut || isPast || isBusy || quantity <= 1}
                                  onClick={() => setQuantities((current) => ({
                                    ...current,
                                    [event._id]: Math.max(1, Number(current[event._id] || 1) - 1),
                                  }))}
                                  className="grid h-9 w-9 place-items-center rounded-lg text-lg font-semibold text-slate-700 transition hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 disabled:cursor-not-allowed disabled:text-slate-400"
                                >
                                  -
                                </button>
                                <span aria-live="polite" className="w-7 text-center text-sm font-semibold text-slate-900">
                                  {quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase tickets for ${event.name}`}
                                  disabled={isSoldOut || isPast || isBusy || quantity >= event.seatsAvailable}
                                  onClick={() => setQuantities((current) => ({
                                    ...current,
                                    [event._id]: Math.min(event.seatsAvailable, Number(current[event._id] || 1) + 1),
                                  }))}
                                  className="grid h-9 w-9 place-items-center rounded-lg text-lg font-semibold text-slate-700 transition hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 disabled:cursor-not-allowed disabled:text-slate-400"
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                disabled={isSoldOut || isPast || isBusy || quantity > event.seatsAvailable}
                                onClick={() => bookEvent(event)}
                                className="inline-flex h-11 min-w-24 items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-800/50 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                              >
                                {isBusy ? 'Booking...' : isPast ? 'Started' : isSoldOut ? 'Sold out' : 'Book'}
                              </button>
                            </>
                          ) : (
                            <Link to="/login" className="inline-flex h-11 items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-800/50">
                              Sign in to book
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-indigo-800">Manage event</p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(event)}
                              className="rounded-lg border border-indigo-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={adminBusyIds.has(event._id)}
                              onClick={() => deleteEvent(event)}
                              className="rounded-lg border border-rose-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <label className="sr-only" htmlFor={`add-seats-${event._id}`}>Number of seats to add for {event.name}</label>
                          <input
                            id={`add-seats-${event._id}`}
                            type="number"
                            min="1"
                            step="1"
                            value={seatCounts[event._id] ?? ''}
                            onChange={(changeEvent) => setSeatCounts((current) => ({ ...current, [event._id]: changeEvent.target.value }))}
                            placeholder="Seats to add"
                            className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-700/40"
                          />
                          <button
                            type="button"
                            disabled={adminBusyIds.has(event._id)}
                            onClick={() => addSeats(event)}
                            className="rounded-lg bg-indigo-950 px-3 text-xs font-semibold text-amber-300 transition hover:bg-indigo-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-700 disabled:opacity-50"
                          >
                            Add seats
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
