let revision = 0;
const listeners = new Set<() => void>();

export function appointmentUpdated() {
  revision += 1;
  listeners.forEach(listener => listener());
}

export function appointmentRevision() {
  return revision;
}

export function subscribeToAppointmentUpdates(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
