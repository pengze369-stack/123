export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const syncCode = String(body.syncCode || '').trim();
    const localState = normalizeState(body);

    if (syncCode.length < 6) {
      return json({ ok: false, error: '同步码至少需要 6 位' }, 400);
    }

    const syncKeyHash = await sha256(syncCode);
    const row = await env.DB.prepare('SELECT data_json, updated_at FROM sync_spaces WHERE sync_key_hash = ?')
      .bind(syncKeyHash)
      .first();
    const remoteState = row ? normalizeState(JSON.parse(row.data_json)) : { tasks: [], deletedTasks: [] };
    const mergedState = mergeSyncState(localState, remoteState);
    const updatedAt = new Date().toISOString();

    await env.DB.prepare(`
      INSERT INTO sync_spaces (sync_key_hash, data_json, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(sync_key_hash) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at
    `).bind(syncKeyHash, JSON.stringify(mergedState), updatedAt).run();

    return json({ ok: true, ...mergedState, updatedAt });
  } catch (error) {
    return json({ ok: false, error: '同步失败，请稍后重试' }, 500);
  }
}

function normalizeState(value) {
  return {
    tasks: Array.isArray(value.tasks) ? value.tasks : [],
    deletedTasks: Array.isArray(value.deletedTasks) ? value.deletedTasks : []
  };
}

function mergeSyncState(localState, remoteState) {
  const deletedTasks = mergeDeletedTasks(localState.deletedTasks || [], remoteState.deletedTasks || []);
  const deletedById = new Map(deletedTasks.map(item => [String(item.id), item]));
  const tasks = mergeTasks(localState.tasks || [], remoteState.tasks || []).filter(task => {
    const deleted = deletedById.get(String(task.id));
    return !deleted || getDateTime(task.updatedAt || task.createdAt) > getDateTime(deleted.deletedAt);
  });

  return { tasks, deletedTasks };
}

function mergeTasks(localTasks, remoteTasks) {
  const byId = new Map();

  for (const task of [...remoteTasks, ...localTasks]) {
    const existing = byId.get(String(task.id));
    if (!existing || getTaskTime(task) >= getTaskTime(existing)) {
      byId.set(String(task.id), task);
    }
  }

  return Array.from(byId.values()).sort((a, b) => getTaskTime(b) - getTaskTime(a));
}

function mergeDeletedTasks(localDeletedTasks, remoteDeletedTasks) {
  const byId = new Map();

  for (const marker of [...remoteDeletedTasks, ...localDeletedTasks]) {
    const existing = byId.get(String(marker.id));
    if (!existing || getDateTime(marker.deletedAt) >= getDateTime(existing.deletedAt)) {
      byId.set(String(marker.id), marker);
    }
  }

  return Array.from(byId.values()).sort((a, b) => getDateTime(b.deletedAt) - getDateTime(a.deletedAt));
}

function getTaskTime(task) {
  return getDateTime(task.updatedAt || task.createdAt);
}

function getDateTime(value) {
  return new Date(value || 0).getTime();
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}
