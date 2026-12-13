import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import AdminEventForm from '../components/AdminEventForm.jsx';

const categories = ['concert', 'conference', 'sports', 'theatre'];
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
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export default function EventsPage() {
  const { token, user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [quantities, setQuantities] = useState({});
  const [now, setNow] = useState(Date.now());
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [savingEvent, setSavingEvent] = useState(false);
  const [adminBusyId, setAdminBusyId] = useState('');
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
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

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
    setNotice('');
    setError('');
    if (new Date(event.dateTime).getTime() <= Date.now()) {
      setError('This event has already started and can no longer be booked.');
      return;
    }
    setBookingId(event._id);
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
      setBookingId('');
    }
  };

  const saveEvent = async (eventData) => {
    setSavingEvent(true);
    setError('');
    try {
      if (editingEvent) {
        await api.put(`/events/${editingEvent._id}`, eventData);
        setNotice('Event updated successfully.');
      } else {
        await api.post('/events', eventData);
        setNotice('Event created successfully.');
      }
      setShowEventForm(false);
      setEditingEvent(null);
      setAppliedFilters((current) => ({ ...current }));
    } catch (requestError) {
      throw new Error(getApiError(requestError, 'Unable to save this event.'));
    } finally {
      setSavingEvent(false);
    }
  };

  const deleteEvent = async (event) => {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return;
    setAdminBusyId(event._id);
    setError('');
    try {
      await api.delete(`/events/${event._id}`);
      setEvents((current) => current.filter((item) => item._id !== event._id));
      setNotice(`${event.name} was deleted.`);
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to delete this event.'));
    } finally {
      setAdminBusyId('');
    }
  };

  const addSeats = async (event) => {
    const seats = Number(seatCounts[event._id]);
    if (!Number.isInteger(seats) || seats <= 0) {
      setError('Enter a positive whole number of seats to add.');
      return;
    }
    setAdminBusyId(event._id);
    setError('');
    try {
      const { data } = await api.post(`/events/${event._id}/add-seats`, { seats });
      setEvents((current) => current.map((item) => item._id === event._id ? data.data : item));
      setSeatCounts((current) => ({ ...current, [event._id]: '' }));
      setNotice(`${seats} seats added to ${event.name}.`);
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to add seats.'));
    } finally {
      setAdminBusyId('');
    }
  };

  const openCreateForm = () => {
    setEditingEvent(null);
    setShowEventForm(true);
  };

  const openEditForm = (event) => {
    setEditingEvent(event);
    setShowEventForm(true);
  };

  const closeEventForm = () => {
    setEditingEvent(null);
    setShowEventForm(false);
  };

  return (
    <>
      <section className="bg-indigo-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-300">
            Make a night of it
          </p>
          <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
                Good times are
                <span className="text-indigo-300"> on the calendar.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-8 text-indigo-100/80">
                Discover live music, local experiences, and the moments you&apos;ll talk about later.
              </p>
            </div>
            <a href="#events" className="w-fit rounded-lg bg-white px-5 py-3 font-semibold text-indigo-950 transition hover:bg-indigo-100">
              Explore events
            </a>
          </div>
        </div>
      </section>

      <section id="events" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        {isAdmin && (
          <section id="admin-tools" className="mb-12 rounded-2xl border border-indigo-200 bg-indigo-50 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">Admin tools</p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">Manage events</h2>
              </div>
              <button
                type="button"
                onClick={showEventForm ? closeEventForm : openCreateForm}
                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {showEventForm && !editingEvent ? 'Close form' : 'Add event'}
              </button>
            </div>
            {showEventForm && (
              <AdminEventForm
                key={editingEvent?._id || 'new-event'}
                event={editingEvent}
                onSave={saveEvent}
                onCancel={closeEventForm}
                saving={savingEvent}
              />
            )}
          </section>
        )}

        <div className="mb-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">The lineup</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Upcoming events</h2>
          </div>
          <form onSubmit={submitFilters} className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="form-label">
              Event name
              <input className="form-input" value={filters.name} onChange={setFilter('name')} placeholder="Search by name" />
            </label>
            <label className="form-label">
              Venue
              <input className="form-input" value={filters.venue} onChange={setFilter('venue')} placeholder="Search by venue" />
            </label>
            <label className="form-label">
              Category
              <select className="form-input" value={filters.category} onChange={setFilter('category')}>
                <option value="">All categories</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label className="form-label">
              From date
              <input className="form-input" type="date" value={filters.startDate} onChange={setFilter('startDate')} />
            </label>
            <label className="form-label">
              To date
              <input className="form-input" type="date" min={filters.startDate || undefined} value={filters.endDate} onChange={setFilter('endDate')} />
            </label>
            <label className="form-label">
              Minimum price
              <input className="form-input" type="number" min="0" step="0.01" value={filters.minPrice} onChange={setFilter('minPrice')} />
            </label>
            <label className="form-label">
              Maximum price
              <input className="form-input" type="number" min="0" step="0.01" value={filters.maxPrice} onChange={setFilter('maxPrice')} />
            </label>
            <div className="flex items-end gap-3">
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700">Search</button>
              <button type="button" onClick={resetFilters} className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Reset</button>
            </div>
          </form>
        </div>

        {notice && <p role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

        {loading ? (
          <p className="py-16 text-center text-slate-500">Loading upcoming events...</p>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-slate-900">
              {Object.values(appliedFilters).some(Boolean) ? 'No events match those filters' : 'The calendar is quiet for now'}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {Object.values(appliedFilters).some(Boolean) ? 'Adjust your search or reset the filters.' : 'Check back soon for new experiences.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const isPast = new Date(event.dateTime).getTime() <= now;
              const quantity = Number(quantities[event._id] || 1);
              const isBusy = bookingId === event._id;
              return (
              <article key={event._id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex h-36 items-end bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-500 p-5">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur">
                    {event.category}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{event.eventCode}</p>
                  <p className="text-sm font-medium text-indigo-600">{formatDate(event.dateTime)}</p>
                  <h3 className="mt-2 text-xl font-bold text-slate-900">{event.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">{event.artist}</p>
                  <p className="mt-4 text-sm text-slate-500">{event.venue}</p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                    <div>
                      <p className="text-lg font-bold text-slate-900">${Number(event.ticketPrice).toFixed(2)}</p>
                      <p className="text-xs text-slate-500">{event.seatsAvailable} seats left</p>
                    </div>
                    {token ? (
                      <div className="flex items-center gap-2">
                        <label className="sr-only" htmlFor={`quantity-${event._id}`}>Ticket quantity</label>
                        <input
                          id={`quantity-${event._id}`}
                          aria-label={`Ticket quantity for ${event.name}`}
                          type="number"
                          min="1"
                          max={event.seatsAvailable}
                          value={quantities[event._id] ?? 1}
                          onChange={(changeEvent) => {
                            const nextQuantity = Math.min(
                              event.seatsAvailable,
                              Math.max(1, Number(changeEvent.target.value) || 1),
                            );
                            setQuantities((current) => ({ ...current, [event._id]: nextQuantity }));
                          }}
                          disabled={!event.seatsAvailable || isPast || isBusy}
                          className="w-16 rounded-lg border border-slate-300 px-2 py-2.5 text-center text-sm disabled:bg-slate-100"
                        />
                        <button
                          type="button"
                          disabled={!event.seatsAvailable || isPast || isBusy || quantity > event.seatsAvailable}
                          onClick={() => bookEvent(event)}
                          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          {isBusy ? 'Booking...' : isPast ? 'Event started' : event.seatsAvailable ? 'Book' : 'Sold out'}
                        </button>
                      </div>
                    ) : (
                      <Link to="/login" className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">
                        Sign in to book
                      </Link>
                    )}
                  </div>
                  {isAdmin && (
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => openEditForm(event)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                          Update
                        </button>
                        <button type="button" disabled={adminBusyId === event._id} onClick={() => deleteEvent(event)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">
                          Delete
                        </button>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <label className="sr-only" htmlFor={`add-seats-${event._id}`}>Seats to add</label>
                        <input
                          id={`add-seats-${event._id}`}
                          type="number"
                          min="1"
                          step="1"
                          value={seatCounts[event._id] ?? ''}
                          onChange={(changeEvent) => setSeatCounts((current) => ({ ...current, [event._id]: changeEvent.target.value }))}
                          placeholder="Seats to add"
                          className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                        <button type="button" disabled={adminBusyId === event._id} onClick={() => addSeats(event)} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-60">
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
