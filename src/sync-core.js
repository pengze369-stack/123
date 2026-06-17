export function mergeTasks(localTasks, remoteTasks) {
  const byId = new Map();

  for (const task of [...remoteTasks, ...localTasks]) {
    const existing = byId.get(task.id);
    if (!existing || getTaskTime(task) >= getTaskTime(existing)) {
      byId.set(task.id, task);
    }
  }

  return Array.from(byId.values()).sort((a, b) => getTaskTime(b) - getTaskTime(a));
}

export function mergeSyncState(localState, remoteState) {
  const deletedTasks = mergeDeletedTasks(localState.deletedTasks || [], remoteState.deletedTasks || []);
  const deletedById = new Map(deletedTasks.map(item => [String(item.id), item]));
  const tasks = mergeTasks(localState.tasks || [], remoteState.tasks || []).filter(task => {
    const deleted = deletedById.get(String(task.id));
    return !deleted || getDateTime(task.updatedAt || task.createdAt) > getDateTime(deleted.deletedAt);
  });

  return { tasks, deletedTasks };
}

export function mergeDeletedTasks(localDeletedTasks, remoteDeletedTasks) {
  const byId = new Map();

  for (const marker of [...remoteDeletedTasks, ...localDeletedTasks]) {
    const existing = byId.get(String(marker.id));
    if (!existing || getDateTime(marker.deletedAt) >= getDateTime(existing.deletedAt)) {
      byId.set(String(marker.id), marker);
    }
  }

  return Array.from(byId.values()).sort((a, b) => getDateTime(b.deletedAt) - getDateTime(a.deletedAt));
}

export function getTaskTime(task) {
  return getDateTime(task.updatedAt || task.createdAt);
}

function getDateTime(value) {
  return new Date(value || 0).getTime();
}
