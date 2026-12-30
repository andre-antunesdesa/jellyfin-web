import { describe, expect, it } from 'vitest';

import { getFolderView, getFolderViewItem, getFolderViewUrl, isMusicFolder } from './folderView';

const folders = getFolderView({ CollectionType: 'folders' }, {});
const music = { Id: 'music', ServerId: 'server', IsFolder: true, Type: 'CollectionFolder', CollectionType: 'music' } as const;
const directory = { Id: 'child', ServerId: 'server', IsFolder: true, Type: 'Folder' } as const;
const view = getFolderView(music, { context: 'folders', collectionType: 'music' });

describe('plain folder navigation', () => {
    it('enters Music from Folders and preserves its type at each level', () => {
        expect(getFolderViewUrl(music, folders)).toBe('#/list?parentId=music&serverId=server&context=folders&collectionType=music');
        expect(isMusicFolder(music, folders)).toBe(true);
        for (const Type of [ 'Folder', 'MusicArtist', 'MusicAlbum' ] as const) {
            const item = { ...directory, Type };
            expect(getFolderViewUrl(item, view)).toBe('#/list?parentId=child&serverId=server&context=folders&collectionType=music');
            expect(isMusicFolder(item, view)).toBe(true);
        }
    });

    it('shows physical directory names for music containers only in Folders', () => {
        const album = { ...directory, Type: 'MusicAlbum', Path: '/Classical/Ludwig van Beethoven', Name: 'Symphonies' } as const;
        const artist = { ...directory, Type: 'MusicArtist', Path: 'D:\\Music\\Artist Vol. 1', Name: 'Artist' } as const;
        expect(getFolderViewItem(album, view).Name).toBe('Ludwig van Beethoven');
        expect(getFolderViewItem(artist, view).Name).toBe('Artist Vol. 1');
        expect(getFolderViewItem(album)).toBe(album);
        expect(getFolderViewItem({ ...album, Path: null }, view).Name).toBe('Symphonies');
        expect(getFolderViewItem({ ...album, Type: 'Audio', IsFolder: false }, view).Name).toBe('Symphonies');
        expect(getFolderViewItem(music, folders)).toBe(music);
    });

    it('keeps non-music directories in Folders without changing playback', () => {
        const photos = { context: 'folders', collectionType: 'homevideos' };
        expect(getFolderViewUrl({ ...directory, Type: 'PhotoAlbum' }, photos)).toContain('context=folders&collectionType=homevideos');
        expect(isMusicFolder(directory, photos)).toBe(false);
        expect(getFolderViewUrl(directory, folders)).toBe('#/list?parentId=child&serverId=server&context=folders');
    });

    it('leaves ordinary libraries, tracks, virtual libraries and specialized routes alone', () => {
        expect(getFolderViewUrl(music, getFolderView(music, {}))).toBeUndefined();
        expect(getFolderViewUrl({ ...directory, Type: 'MusicAlbum' })).toBeUndefined();
        expect(getFolderViewUrl({ ...directory, Type: 'Audio', IsFolder: false }, view)).toBeUndefined();
        expect(getFolderViewUrl({ ...directory, Type: 'MusicArtist', IsFolder: false }, view)).toBeUndefined();
        for (const Type of [ 'Series', 'Season', 'BoxSet', 'Playlist', 'UserView' ] as const) {
            expect(getFolderViewUrl({ ...directory, Type }, view)).toBeUndefined();
        }
        for (const CollectionType of [ 'boxsets', 'playlists', 'livetv' ]) {
            expect(getFolderViewUrl({ ...music, CollectionType }, folders)).toBeUndefined();
        }
    });
});
