import { beforeEach, describe, expect, it, vi } from 'vitest';

import { playMusicFolder } from './musicFolder';

const { manager, toast } = vi.hoisted(() => ({
    manager: { getItemsForPlayback: vi.fn(), play: vi.fn(), queue: vi.fn(), queueNext: vi.fn() },
    toast: vi.fn()
}));

vi.mock('./playbackmanager', () => ({ playbackManager: manager }));
vi.mock('../toast/toast', () => ({ default: toast }));
vi.mock('lib/globalize', () => ({ default: { translate: (key: string) => key } }));
vi.mock('scripts/settings/userSettings', () => ({
    getSortValuesLegacy: () => ({ sortBy: 'SortName', sortOrder: 'Descending' })
}));

const folder = { Id: 'folder', ServerId: 'server', Type: 'MusicArtist' } as const;
const items = [ { Id: 'one' }, { Id: 'two' } ];

describe('music folder playback', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        manager.getItemsForPlayback.mockResolvedValue({ Items: items });
    });

    it.each([ 'play', 'resume', 'shuffle', 'queue', 'queuenext' ] as const)('expands the same audio subtree for %s', async action => {
        await playMusicFolder(folder, action);
        expect(manager.getItemsForPlayback).toHaveBeenCalledWith('server', {
            ParentId: 'folder',
            MediaTypes: 'Audio',
            Recursive: true,
            Filters: 'IsNotFolder',
            Limit: 300,
            SortBy: action === 'shuffle' ? 'Random' : 'SortName',
            SortOrder: 'Descending'
        });
        if (action === 'queue') expect(manager.queue).toHaveBeenCalledWith({ items });
        else if (action === 'queuenext') expect(manager.queueNext).toHaveBeenCalledWith({ items });
        else expect(manager.play).toHaveBeenCalledWith({ items, autoplay: true });
    });

    it('keeps active list filters and sort preferences', async () => {
        await playMusicFolder(folder, 'play', { Filters: 'IsFavorite', SortBy: 'DateCreated', SortOrder: 'Ascending' });
        expect(manager.getItemsForPlayback).toHaveBeenCalledWith('server', expect.objectContaining({
            Filters: 'IsFavorite,IsNotFolder', SortBy: 'DateCreated', SortOrder: 'Ascending'
        }));
    });

    it('leaves playback alone on an empty folder or failed query', async () => {
        manager.getItemsForPlayback.mockResolvedValueOnce({ Items: [] }).mockRejectedValueOnce(new Error());
        await playMusicFolder(folder, 'play');
        expect(toast).toHaveBeenCalledWith('MessageNoItemsAvailable');
        await playMusicFolder(folder, 'play');
        expect(toast).toHaveBeenCalledWith('PlaybackError.SERVER_ERROR');
        expect(manager.play).not.toHaveBeenCalled();
    });
});
