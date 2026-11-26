import { assert } from 'chai';
import { Session } from '../src/modules/chatManager';
import { clearPref } from '../src/utils/prefs';

describe('article chat preferences', function () {
  it('shares remembered settings across readers of one article and keeps other articles on the defaults', async function () {
    const article = new Zotero.Item('journalArticle');
    const other = new Zotero.Item('journalArticle');
    await article.saveTx();
    await other.saveTx();
    const prefix = `chat.article.${article.libraryID}.${article.key}`;
    try {
      const reader = new Session('article:first');
      reader.itemId = article.id;
      assert.equal(reader.chatMode, 'full-text');
      assert.equal(reader.thinkingEffort, 'medium');
      reader.chatMode = 'normal';
      reader.thinkingEffort = 'high';
      reader.codexThinkingEffort = 'xhigh';

      const reopened = new Session('article:reopened');
      reopened.itemId = article.id;
      assert.equal(reopened.chatMode, 'normal');
      assert.equal(reopened.thinkingEffort, 'high');
      assert.equal(reopened.codexThinkingEffort, 'xhigh');
      reopened.chatMode = 'agent';
      assert.equal(reader.chatMode, 'agent');

      reopened.itemId = other.id;
      assert.equal(reopened.chatMode, 'full-text');
      assert.equal(reopened.thinkingEffort, 'medium');
      assert.isUndefined(reopened.codexThinkingEffort);
    } finally {
      for (const name of ['mode', 'effort', 'codexEffort']) clearPref(`${prefix}.${name}`);
      await article.eraseTx();
      await other.eraseTx();
    }
  });
});
