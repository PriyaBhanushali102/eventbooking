import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import AdminEventForm from '../components/AdminEventForm.jsx';
import api, { getApiError } from '../services/api.js';

export default function AdminEventEditPage() {
  const { eventId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const initialEvent = location.state?.event?._id === eventId ? location.state.event : null;
  const [event, setEvent] = useState(initialEvent);
  const [loading, setLoading] = useState(!initialEvent);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const routedEvent = location.state?.event;
    if (routedEvent?._id === eventId) {
      setEvent(routedEvent);
      setError('');
      setLoading(false);
      return undefined;
    }

    let active = true;
    setEvent(null);
    setLoading(true);
    setError('');

    api.get('/events')
      .then(({ data }) => {
        if (!active) return;
        const foundEvent = (data.data || []).find((item) => item._id === eventId);
        if (foundEvent) {
          setEvent(foundEvent);
        } else {
          setError('This event could not be found. It may have been removed or is no longer upcoming.');
        }
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Unable to load this event.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [eventId, location.state]);

  const saveEvent = async (eventData) => {
    setSaving(true);
    try {
      await api.put(`/events/${eventId}`, eventData);
      navigate('/', { replace: true });
    } catch (requestError) {
      throw new Error(getApiError(requestError, 'Unable to update this event.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900">
        <span aria-hidden="true">&larr;</span>
        Back to events
      </Link>

      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">Event management</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Edit event</h1>
        <p className="mt-2 text-sm text-slate-600">Update the details attendees see on the event listing.</p>
      </div>

      {loading && (
        <div role="status" className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
          Loading event details...
        </div>
      )}

      {error && (
        <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!loading && event && (
        <AdminEventForm
          key={event._id}
          event={event}
          onSave={saveEvent}
          onCancel={() => navigate('/')}
          saving={saving}
        />
      )}
    </section>
  );
}
