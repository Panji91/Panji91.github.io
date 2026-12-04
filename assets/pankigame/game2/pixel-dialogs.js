'use strict';

(() => {
  const game = ArtisanGame.prototype;
  const element = id => document.getElementById(id);
  const characterDialogs = new Set(['character-create', 'character-nickname', 'character-delete']);
  const open = [
    ['openClasses','classes'],
    ['openCharacterCreate','character-create'],
    ['openCharacterNickname','character-nickname'],
    ['openCharacterDelete','character-delete']
  ];

  for (const [method, panel] of open) {
    const show = game[method];
    game[method] = function(...args) {
      const result = show.apply(this,args);
      if (this.panel === panel) element('closeDialog').hidden = false;
      return result;
    };
  }

  game.close = function() {
    if (!element('itemInspector').hidden) {
      this.closeItemInspector();
      return;
    }
    if (!this.panel || this.panel === 'title' || this.panel === 'death' || this.cinematic) return;
    this.drag?.cancel();

    if (characterDialogs.has(this.panel)) {
      this.nicknameIntent = null;
      this.deleteCharacterIntent = null;
      this.openClasses();
      return;
    }

    const roster = this.characterRoster;
    const active = roster?.slots[roster.active];
    if (this.fromTitle || !this.hasSave || !active || active.nicknamePending || this.characterSelectionRequired) {
      if (this.showTitle()) this.fromTitle = false;
      return;
    }
    PankiGame.prototype.close.call(this);
  };

  const instance = window.game;
  element('closeDialog').onclick = () => instance.close();
  element('inspectClose').onclick = () => instance.closeItemInspector();
  element('titleTransferButton').onclick = () => {
    instance.leaveTitle();
    instance.fromTitle = true;
    instance.openSaveTransfer();
  };
})();
