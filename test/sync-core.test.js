import test from 'node:test';
import assert from 'node:assert/strict';

import { mergeSyncState, mergeTasks } from '../src/sync-core.js';

test('mergeTasks keeps the newer task when local and remote share an id', () => {
  const result = mergeTasks(
    [{ id: 1, text: '旧任务', updatedAt: '2026-06-17T01:00:00.000Z' }],
    [{ id: 1, text: '新任务', updatedAt: '2026-06-17T02:00:00.000Z' }]
  );

  assert.equal(result.length, 1);
  assert.equal(result[0].text, '新任务');
});

test('mergeTasks keeps tasks that only exist on one side', () => {
  const result = mergeTasks(
    [{ id: 1, text: '电脑任务', updatedAt: '2026-06-17T01:00:00.000Z' }],
    [{ id: 2, text: '手机任务', updatedAt: '2026-06-17T01:30:00.000Z' }]
  );

  assert.deepEqual(result.map(task => task.text).sort(), ['手机任务', '电脑任务']);
});

test('mergeSyncState removes a task when its delete marker is newer', () => {
  const result = mergeSyncState(
    {
      tasks: [{ id: 1, text: '已删除任务', updatedAt: '2026-06-17T01:00:00.000Z' }],
      deletedTasks: [{ id: 1, deletedAt: '2026-06-17T02:00:00.000Z' }]
    },
    {
      tasks: [],
      deletedTasks: []
    }
  );

  assert.deepEqual(result.tasks, []);
  assert.deepEqual(result.deletedTasks, [{ id: 1, deletedAt: '2026-06-17T02:00:00.000Z' }]);
});
