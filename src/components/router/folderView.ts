import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';

import type { ItemDto } from 'types/base/models/item-dto';

interface FolderView {
    context?: string;
    collectionType?: string;
}

const directoryTypes = new Set<string>([
    BaseItemKind.CollectionFolder,
    BaseItemKind.Folder,
    BaseItemKind.PhotoAlbum,
    BaseItemKind.MusicArtist,
    BaseItemKind.MusicAlbum
]);

const virtualLibraries = new Set<string>([
    CollectionType.Boxsets,
    CollectionType.Playlists,
    CollectionType.Livetv
]);

/** Only the Folders entry point and lists reached through it inherit this context. */
export function getFolderView(parent: ItemDto | undefined, params: FolderView): FolderView | undefined {
    if (parent?.CollectionType === CollectionType.Folders) {
        return { context: CollectionType.Folders };
    }
    if (params.context === CollectionType.Folders) {
        return { context: params.context, collectionType: params.collectionType };
    }
}

function isDirectory(item: ItemDto, view?: FolderView) {
    return view?.context === CollectionType.Folders && !!item.IsFolder && !!item.Id
        && directoryTypes.has(item.Type || '') && !virtualLibraries.has(item.CollectionType || '');
}

/** An artist or album title can come from a track several directories below this folder. */
export function getFolderViewItem(item: ItemDto, view?: FolderView): ItemDto {
    if (!isDirectory(item, view) || (item.Type !== BaseItemKind.MusicAlbum && item.Type !== BaseItemKind.MusicArtist)) {
        return item;
    }

    const name = item.Path?.split(/[\\/]/).pop();
    return name && name !== item.Name ? { ...item, Name: name } : item;
}

export function getFolderViewUrl(item: ItemDto, view?: FolderView) {
    if (isDirectory(item, view)) {
        const type = item.CollectionType || view?.collectionType;
        const suffix = type ? `&collectionType=${encodeURIComponent(type)}` : '';
        return `#/list?parentId=${item.Id}&serverId=${item.ServerId}&context=folders${suffix}`;
    }
}

export function isMusicFolder(item: ItemDto | undefined, view?: FolderView) {
    return !!item && isDirectory(item, view) && (item.CollectionType || view?.collectionType) === CollectionType.Music;
}
