import { useCallback, useEffect, useState } from 'react';
import api, { getApiError } from '../services/api.js';

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelingId, setCancelingId] = useState('');
  const [now, setNow] = useState(Date.now());

  const loadBookings = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/bookings/me');
      setBookings(data.data || []);
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to load your bookings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const cancelBooking = async (bookingId) => {
    setError('');
    setCancelingId(bookingId);
    try {
      const { data } = await api.post(`/bookings/${bookingId}/cancel`);
      setBookings((current) =>
        current.map((booking) => booking._id === bookingId ? data.data : booking),
      );
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to cancel this booking.'));
    } finally {
      setCancelingId('');
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">Your plans</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">My bookings</h1>
      <p className="mt-2 text-slate-600">All your upcoming experiences, in one place.</p>

      {error && <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}
      {loading ? (
        <p className="py-16 text-center text-slate-500">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">No bookings yet</h2>
          <p className="mt-2 text-sm text-slate-500">When you book an event, it will show up here.</p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => (
            <article key={booking._id} className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{booking.event?.name || 'Event unavailable'}</h2>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${booking.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {booking.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{booking.event?.venue || ''}</p>
                {booking.event?.dateTime && <p className="mt-2 text-sm text-slate-500">{formatDate(booking.event.dateTime)}</p>}
                <p className="mt-2 text-sm text-slate-500">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} · ${Number(booking.totalPrice).toFixed(2)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Booked {formatDate(booking.bookedAt || booking.createdAt)}
                </p>
              </div>
              {booking.status === 'confirmed' && booking.event?.dateTime && new Date(booking.event.dateTime).getTime() > now && (
                <button
                  type="button"
                  disabled={cancelingId === booking._id}
                  onClick={() => cancelBooking(booking._id)}
                  className="w-fit rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-wait disabled:opacity-60"
                >
                  {cancelingId === booking._id ? 'Canceling...' : 'Cancel booking'}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
