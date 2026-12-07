import test from 'node:test';
import assert from 'node:assert/strict';
import { currentConfig, isCommunityPostsPath, applyConfigToRoot } from '../src/core/config.js';

test('isCommunityPostsPath matches channel /posts, /community, and /post routes without matching Home or Watch', () => {
    assert.equal(isCommunityPostsPath('/@IShowSpeed/posts'), true);
    assert.equal(isCommunityPostsPath('/@IShowSpeed/community'), true);
    assert.equal(isCommunityPostsPath('/channel/UCWsDFcIhY2DBi3GB5uykGXA/posts'), true);
    assert.equal(isCommunityPostsPath('/c/SomeChannel/community'), true);
    assert.equal(isCommunityPostsPath('/post/Ugkx123456'), true);

    assert.equal(isCommunityPostsPath('/'), false);
    assert.equal(isCommunityPostsPath('/feed/subscriptions'), false);
    assert.equal(isCommunityPostsPath('/watch'), false);
    assert.equal(isCommunityPostsPath('/@IShowSpeed/videos'), false);
});

test('applyConfigToRoot disables ytc-hide-community on channel /posts tab to prevent blank infinite spinner', () => {
    const prevLoc = globalThis.location;
    const prevDoc = globalThis.document;
    const prevHide = currentConfig.hideCommunity;

    const rootClasses = new Set();
    const bodyClasses = new Set();
    const makeClassList = (set) => ({
        toggle: (name, force) => (force ? set.add(name) : set.delete(name)),
        contains: (name) => set.has(name)
    });

    globalThis.document = {
        documentElement: { classList: makeClassList(rootClasses), setAttribute() {} },
        body: { classList: makeClassList(bodyClasses), setAttribute() {} }
    };

    try {
        currentConfig.hideCommunity = true;

        // On Home feed: hides community posts
        globalThis.location = { pathname: '/' };
        applyConfigToRoot(false);
        assert.equal(rootClasses.has('ytc-hide-community'), true);
        assert.equal(bodyClasses.has('ytc-hide-community'), true);

        // On channel /posts tab: must NOT apply ytc-hide-community
        globalThis.location = { pathname: '/@IShowSpeed/posts' };
        applyConfigToRoot(false);
        assert.equal(rootClasses.has('ytc-hide-community'), false);
        assert.equal(bodyClasses.has('ytc-hide-community'), false);
    } finally {
        currentConfig.hideCommunity = prevHide;
        globalThis.location = prevLoc;
        globalThis.document = prevDoc;
    }
});
