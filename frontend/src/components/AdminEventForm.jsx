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
    setForm((current) => ({ ...current, [field]: changeEvent.target.value }));
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
      {error && (
        <p role="alert" className="sm:col-span-2 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}
      <label className="form-label">
        Event code
        <input className="form-input" required value={form.eventCode} onChange={updateField('eventCode')} />
      </label>
      <label className="form-label">
        Event name
        <input className="form-input" required value={form.name} onChange={updateField('name')} />
      </label>
      <label className="form-label">
        Artist / host
        <input className="form-input" required value={form.artist} onChange={updateField('artist')} />
      </label>
      <label className="form-label">
        Venue
        <input className="form-input" required value={form.venue} onChange={updateField('venue')} />
      </label>
      <label className="form-label">
        Category
        <select className="form-input" value={form.category} onChange={updateField('category')}>
          {categories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </label>
      <label className="form-label">
        Date and time
        <input
          className="form-input"
          type="datetime-local"
          required
          min={toLocalDateTime()}
          value={form.dateTime}
          onChange={updateField('dateTime')}
        />
      </label>
      <label className="form-label">
        Ticket price
        <input
          className="form-input"
          type="number"
          min="0"
          step="0.01"
          required
          value={form.ticketPrice}
          onChange={updateField('ticketPrice')}
        />
      </label>
      <label className="form-label">
        Total seats
        <input
          className="form-input"
          type="number"
          min={Math.max(1, soldSeats)}
          step="1"
          required
          value={form.totalSeats}
          onChange={updateField('totalSeats')}
          disabled={Boolean(event)}
        />
        {event && <span className="text-xs font-normal text-slate-500">Use Add seats on the event card to increase capacity.</span>}
      </label>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {saving ? 'Saving...' : event ? 'Save changes' : 'Create event'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Cancel
        </button>
      </div>
    </form>
  );
}
