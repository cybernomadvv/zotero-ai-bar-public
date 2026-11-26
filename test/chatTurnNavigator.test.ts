import { assert } from 'chai';
import {
  createChatTurnNavigator,
  getChatInputMaxWidth,
  getActiveTurnIndex,
  getCenteredMarkerPositions,
  getHoverMarkerWidth,
  getMarkerGroupMaskBounds,
  getMarkerHitIndex,
  pairChatTurnRoles,
  shouldUseCompactNavigator,
} from '../src/components/chatTurnNavigator';

describe('chatTurnNavigator', function () {
  it('keeps the navigator compact until the 48rem input reaches its maximum width', function () {
    assert.equal(getChatInputMaxWidth(16), 768);
    assert.equal(getChatInputMaxWidth(13), 624);
    assert.isTrue(shouldUseCompactNavigator(767.9, 16));
    assert.isFalse(shouldUseCompactNavigator(768, 16));
    assert.isFalse(shouldUseCompactNavigator(520, 10));
  });

  it('pairs user and assistant nodes into turns while preserving incomplete turns', function () {
    assert.deepEqual(pairChatTurnRoles(['user', 'assistant', 'user', 'assistant']), [
      { userIndex: 0, assistantIndex: 1 },
      { userIndex: 2, assistantIndex: 3 },
    ]);
    assert.deepEqual(pairChatTurnRoles(['assistant', 'user', 'assistant', 'user']), [
      { assistantIndex: 0 },
      { userIndex: 1, assistantIndex: 2 },
      { userIndex: 3 },
    ]);
  });

  it('centers markers with a fixed gap and only compresses dense groups', function () {
    assert.deepEqual(getCenteredMarkerPositions(0, 100, 10, 10), []);
    assert.deepEqual(getCenteredMarkerPositions(1, 100, 10, 10), [50]);
    assert.deepEqual(getCenteredMarkerPositions(3, 100, 10, 10), [40, 50, 60]);

    const dense = getCenteredMarkerPositions(100, 60, 10, 10);
    assert.lengthOf(dense, 100);
    assert.equal(dense[0], 10);
    assert.equal(dense.at(-1), 50);
    assert.isTrue(dense.every((position, index) => index === 0 || position > dense[index - 1]));
  });

  it('shrinks marker widths with distance from the hovered turn', function () {
    assert.equal(getHoverMarkerWidth(4, 4), 26);
    assert.equal(getHoverMarkerWidth(3, 4), 20);
    assert.equal(getHoverMarkerWidth(2, 4), 14);
    assert.equal(getHoverMarkerWidth(1, 4), 8);
    assert.equal(getHoverMarkerWidth(0, 4), 8);
  });

  it('limits the mask to the centered marker group', function () {
    assert.isUndefined(getMarkerGroupMaskBounds([], 100));
    assert.deepEqual(getMarkerGroupMaskBounds([50], 100), { top: 32, height: 36 });
    assert.deepEqual(getMarkerGroupMaskBounds([40, 50, 60], 100), { top: 22, height: 56 });
    assert.deepEqual(getMarkerGroupMaskBounds([2, 8], 10), { top: 0, height: 10 });
  });

  it('maps gaps to the nearest marker but ignores space outside the marker group', function () {
    const positions = [40, 50, 60];
    assert.equal(getMarkerHitIndex(positions, 40), 0);
    assert.equal(getMarkerHitIndex(positions, 53), 1);
    assert.equal(getMarkerHitIndex(positions, 45), 0);
    assert.equal(getMarkerHitIndex(positions, 55), 1);
    assert.equal(getMarkerHitIndex(positions, 20), -1);
    assert.equal(getMarkerHitIndex(positions, 80), -1);
    assert.equal(getMarkerHitIndex(positions, 20, Infinity), 0);
    assert.equal(getMarkerHitIndex(positions, 80, Infinity), 2);
  });

  it('shows previews and scrubs turns in a narrow chat', function () {
    const doc = Zotero.getMainWindow().document;
    const messages = doc.createElement('div');
    const scope = globalThis as typeof globalThis & { addon: typeof addon };
    const originalAddon = scope.addon;
    scope.addon = (Zotero as typeof Zotero & { ZAIBar: typeof addon }).ZAIBar;
    try {
      for (const text of ['First question', 'Second question', 'Third question']) {
        const message = doc.createElement('div');
        message.dataset.chatRole = 'user';
        message.dataset.chatPreviewText = text;
        messages.append(message);
      }
      const navigation = createChatTurnNavigator(doc, messages);
      const rail = navigation.shell.querySelector<HTMLElement>('.chat-turn-navigator')!;
      const preview = rail.querySelector<HTMLElement>('.chat-turn-navigator-preview')!;
      const scrolls: ScrollToOptions[] = [];
      messages.scrollTo = (options?: ScrollToOptions | number) => scrolls.push(options as ScrollToOptions);
      rail.setPointerCapture = () => {};
      Object.defineProperties(navigation.shell, { clientWidth: { value: 320 }, clientHeight: { value: 100 } });
      try {
        navigation.refresh();
        assert.equal(navigation.shell.dataset.navigatorVisible, 'true');
        assert.equal(rail.querySelectorAll('.chat-turn-navigator-marker').length, 3);
        const pointer = (type: string, clientY: number) => {
          rail.dispatchEvent(new doc.defaultView!.PointerEvent(type, { pointerId: 1, pointerType: 'mouse', clientY }));
        };
        pointer('pointermove', 40);
        assert.isFalse(preview.hidden);
        assert.include(preview.textContent, 'First question');
        assert.lengthOf(scrolls, 0);
        pointer('pointerdown', 40);
        pointer('pointermove', 90);
        assert.include(preview.textContent, 'Third question');
        assert.equal(scrolls.at(-1)?.behavior, 'instant');
        pointer('lostpointercapture', 90);
        pointer('pointermove', 50);
        assert.include(preview.textContent, 'Second question');
        assert.lengthOf(scrolls, 2);
      } finally {
        navigation.dispose();
      }
    } finally {
      scope.addon = originalAddon;
    }
  });

  it('selects the turn near the upper reading probe and locks to the last turn at the bottom', function () {
    const offsets = [0, 420, 920];
    assert.equal(getActiveTurnIndex(offsets, 0, 600, 1500), 0);
    assert.equal(getActiveTurnIndex(offsets, 350, 600, 1500), 1);
    assert.equal(getActiveTurnIndex(offsets, 900, 600, 1500), 2);
    assert.equal(getActiveTurnIndex([], 0, 600, 600), -1);
  });
});
