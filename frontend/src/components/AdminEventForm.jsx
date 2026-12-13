import { useState } from 'react';

const categories = ['concert', 'conference', 'sports', 'theatre'];

function toLocalDateTime(value) {
  const date = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export default function AdminEventForm({
  event,
  onSave,
  onCancel,
  saving,
}) {
  const [form, setForm] = useState(() => ({
    eventCode: event?.eventCode || '',
    name: event?.name || '',
    artist: event?.artist || '',
    venue: event?.venue || '',
    category: event?.category || categories[0],
    dateTime: toLocalDateTime(event?.dateTime),
    ticketPrice: event?.ticketPrice ?? '',
    totalSeats: event?.totalSeats ?? '',
  }));
  const [error, setError] = useState('');
  const soldSeats = event ? event.totalSeats - event.seatsAvailable : 0;

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    setError('');

    const dateTime = new Date(form.dateTime);
    const totalSeats = Number(form.totalSeats);
    const ticketPrice = Number(form.ticketPrice);

    if (Number.isNaN(dateTime.getTime()) || dateTime <= new Date()) {
      setError('Choose a date and time in the future.');
      return;
    }

    if (
      !Number.isInteger(totalSeats) ||
      totalSeats < Math.max(1, soldSeats) ||
      !Number.isFinite(ticketPrice) ||
      ticketPrice < 0
    ) {
      setError('Enter a valid ticket price and a capacity that covers tickets already sold.');
      return;
    }

    try {
      await onSave({
        ...form,
        dateTime: dateTime.toISOString(),
        ticketPrice,
        totalSeats,
      });
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  const updateField = (field) => (changeEvent) => {
    setError('');
    setForm((current) => ({ ...current, [field]: changeEvent.target.value }));
  };

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700">
              {event ? 'E' : '+'}
            </span>
            <h3 className="text-lg font-bold text-slate-900">
              {event ? 'Edit event details' : 'Create an event'}
            </h3>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            {event
              ? 'Update the event information shown to attendees.'
              : 'Add the details attendees need to discover your event.'}
          </p>
        </div>
        <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
          {event ? 'Editing' : 'New event'}
        </span>
      </div>

      <form onSubmit={handleSubmit}>
        {error && (
          <div role="alert" className="mx-5 mt-5 flex gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 sm:mx-7">
            <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-100 text-xs font-bold text-rose-700">!</span>
            <p className="text-sm text-rose-800">{error}</p>
          </div>
        )}

        <div className="grid gap-x-6 gap-y-5 px-5 py-6 sm:grid-cols-2 sm:px-7">
          <div className="sm:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Event information</p>
          </div>

          <label htmlFor="admin-event-name" className="form-label">
            Event name <span className="text-rose-600">*</span>
            <input
              id="admin-event-name"
              className="form-input"
              required
              maxLength={120}
              placeholder="e.g. Summer Music Festival"
              value={form.name}
              onChange={updateField('name')}
            />
          </label>

          <label htmlFor="admin-event-code" className="form-label">
            Event code <span className="text-rose-600">*</span>
            <input
              id="admin-event-code"
              className="form-input uppercase"
              required
              placeholder="e.g. SUMMER2026"
              value={form.eventCode}
              onChange={updateField('eventCode')}
            />
          </label>

          <label htmlFor="admin-event-artist" className="form-label">
            Artist or host <span className="text-rose-600">*</span>
            <input
              id="admin-event-artist"
              className="form-input"
              required
              placeholder="Performer or event host"
              value={form.artist}
              onChange={updateField('artist')}
            />
          </label>

          <label htmlFor="admin-event-venue" className="form-label">
            Venue <span className="text-rose-600">*</span>
            <input
              id="admin-event-venue"
              className="form-input"
              required
              placeholder="Venue name or location"
              value={form.venue}
              onChange={updateField('venue')}
            />
          </label>

          <label htmlFor="admin-event-category" className="form-label">
            Category <span className="text-rose-600">*</span>
            <select
              id="admin-event-category"
              className="form-input"
              value={form.category}
              onChange={updateField('category')}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </option>
              ))}
            </select>
          </label>

          <div className="sm:col-span-2">
            <div className="mb-5 border-t border-slate-100" />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Schedule and tickets</p>
          </div>

          <label htmlFor="admin-event-date" className="form-label">
            Date and time <span className="text-rose-600">*</span>
            <input
              id="admin-event-date"
              className="form-input"
              type="datetime-local"
              required
              min={toLocalDateTime()}
              value={form.dateTime}
              onChange={updateField('dateTime')}
            />
          </label>

          <label htmlFor="admin-event-price" className="form-label">
            Ticket price <span className="text-rose-600">*</span>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-500">$</span>
              <input
                id="admin-event-price"
                className="form-input pl-8"
                type="number"
                min="0"
                step="0.01"
                required
                placeholder="0.00"
                value={form.ticketPrice}
                onChange={updateField('ticketPrice')}
              />
            </div>
            <span className="text-xs font-normal text-slate-500">Enter 0 for a free event.</span>
          </label>

          <label htmlFor="admin-event-seats" className="form-label sm:col-span-2">
            Total seats <span className="text-rose-600">*</span>
            <input
              id="admin-event-seats"
              className="form-input max-w-sm disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
              type="number"
              min={Math.max(1, soldSeats)}
              step="1"
              required
              value={form.totalSeats}
              onChange={updateField('totalSeats')}
              disabled={Boolean(event)}
              aria-describedby={event ? 'admin-event-seats-help' : undefined}
            />
            {event ? (
              <span id="admin-event-seats-help" className="text-xs font-normal text-slate-500">
                {soldSeats} {soldSeats === 1 ? 'seat has' : 'seats have'} already been sold. Use Add seats on the event card to expand capacity.
              </span>
            ) : (
              <span className="text-xs font-normal text-slate-500">Set the initial booking capacity.</span>
            )}
          </label>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-800/50 disabled:cursor-wait disabled:opacity-60"
          >
            {saving && (
              <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            )}
            {saving ? 'Saving event...' : event ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </div>
  );
}
