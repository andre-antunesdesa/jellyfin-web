import globalize from 'lib/globalize';
import { getSortValuesLegacy } from 'scripts/settings/userSettings';
import type { ItemDto } from 'types/base/models/item-dto';
import toast from '../toast/toast';
import { playbackManager } from './playbackmanager';

interface FolderQuery {
    Filters?: string;
    SortBy?: string;
    SortOrder?: string;
}

/** Expand the physical parent rather than matching tracks by artist or album tags. */
export async function playMusicFolder(item: ItemDto, action: 'play' | 'resume' | 'shuffle' | 'queue' | 'queuenext', query: FolderQuery = {}) {
    const sort = getSortValuesLegacy(`items-${item.Id}-Folder`, 'IsFolder,SortName');
    const result = await playbackManager.getItemsForPlayback(item.ServerId, {
        ...query,
        ParentId: item.Id,
        Recursive: true,
        MediaTypes: 'Audio',
        Filters: query.Filters ? `${query.Filters},IsNotFolder` : 'IsNotFolder',
        SortBy: action === 'shuffle' ? 'Random' : query.SortBy || sort.sortBy,
        SortOrder: query.SortOrder || sort.sortOrder,
        Limit: 300
    }).catch(() => {
        toast(globalize.translate('PlaybackError.SERVER_ERROR'));
    });

    if (!result) return;
    const items = result.Items;
    if (!items?.length) {
        toast(globalize.translate('MessageNoItemsAvailable'));
        return;
    }

    if (action === 'queue') return playbackManager.queue({ items });
    if (action === 'queuenext') return playbackManager.queueNext({ items });
    return playbackManager.play({ items, autoplay: true });
}
