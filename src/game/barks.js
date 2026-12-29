import { PERSONAS } from './personas.js';

const BARK_LINES = {
  shiftIn: {
    snip: ['MY TURN TO CUT!', 'OOH, FRESH HEM!', 'HOLD STILL, DARLING!', 'SNIP-SNAP, HEHE!'],
    rig: ['HOUSE ALWAYS WINS.', 'DEAL ME IN.', 'NICE ODDS, CHUMP.', 'READ EM & WEEP.'],
    von: ['STEP ASIDE, PEASANTS.', 'HOW DREADFULLY MESSY.', 'MY COURT NOW.', 'KNEEL, VERMIN.']
  },
  interrupt: {
    von_snip: ['QUIT SMASHING MY SEAMS!', 'MIND THE HEMLINE, BRUTE!', 'SO TACKY, DEAR!'],
    rig_snip: ['STOP BETTING MY THREAD!', 'CHEAP TRICKS, DEALER!'],
    snip_rig: ['EYES ON THE CARDS, PSYCHO!', 'TOO MUCH VELVET, WEIRDO!'],
    von_rig: ['YOU SUCK AT BLUFFING.', 'LET A PRO RUN IT.'],
    snip_von: ['UGH, QUIT BLEEDING ON ME.', 'SCISSORS? HOW DROLL.'],
    rig_von: ['NO MORE FOLDING.', 'BORROWING THE WHEEL.']
  },
  fracture: [
    'WAIT - WHOS DRIVING?!',
    'GET OUT OF MY HEAD!',
    'STOP PULLING THE WHEEL!',
    'ALL THREE?! FINE!!',
    'MY BRAIN IS TEARING!'
  ],
  events: {
    snip: {
      overdrive: ['GRAND HEMLINE!!', 'ALTERATIONS COMPLETE!'],
      counter: ['TACKY SWING!', 'FITS LIKE A SHROUD!'],
      hurt: ['OW! MY COLLAR!'],
      garrote: ['COME HERE, SWEETIE!'],
      bossBreak: ['WIDE OPEN, DARLING!', 'TIME FOR FITTINGS!'],
      bossPhase2: ['SECOND DRAFT? NO!']
    },
    rig: {
      overdrive: ['ALL IN! SPIN IT!!', 'NO MORE BETS!'],
      counter: ['RIGGED FROM START!', 'NICE TELL, PAL.'],
      jackpot: ['SEVEN-SEVEN-SEVEN!', 'JACKPOT, BABY!'],
      bankShot: ['OFF THE RAILS!', 'CALL THAT POCKET!'],
      hurt: ['HEY, WATCH THE HAT!'],
      bossBreak: ['HOUSE TAKES ALL!', 'BAD REVIEW, PAL!'],
      bossPhase2: ['SHUFFLE IT AGAIN!']
    },
    von: {
      overdrive: ['BOW TO MY FISTS!!', 'UTTERLY CRUSHED!'],
      counter: ['HOW RUDE!', 'INSOLENT WRETCH!'],
      shatter: ['SHATTER, FILTH!', 'EXQUISITE CRACK!'],
      jackpot: ['FREE MONEY? HMPH.'],
      hurt: ['MY COAT!!'],
      bossBreak: ['HOW DERIVATIVE!', 'KNEEL, CRITIC!'],
      bossPhase2: ['MORE PAPER? TRASH!']
    }
  }
};

export class BarkDirector {
  constructor() {
    this.current = null;
    this.cooldown = 0;
    this._cursor = Object.create(null);
  }

  reset() {
    this.current = null;
    this.cooldown = 0;
  }

  _pick(bucketKey, list) {
    if (!list || list.length === 0) return '';
    const idx = (this._cursor[bucketKey] || 0) % list.length;
    this._cursor[bucketKey] = idx + 1;
    return list[idx];
  }

  playVoice(personaId, sfx, intense = false, glitch = false) {
    if (!sfx) return;
    if (glitch) {
      sfx.voiceGlitch();
      return;
    }
    if (personaId === 'snip') sfx.voiceSnip(intense);
    else if (personaId === 'rig') sfx.voiceRig(intense);
    else sfx.voiceVon(intense);
  }

  trigger(personaId, category, subkey = null, sfx = null, opts = {}) {
    const force = !!opts.force;
    if (!force && this.cooldown > 0) return false;

    let text = '';
    if (category === 'fracture') {
      text = this._pick('fracture', BARK_LINES.fracture);
    } else if (category === 'interrupt' && subkey && BARK_LINES.interrupt[subkey]) {
      text = this._pick(`int_${subkey}`, BARK_LINES.interrupt[subkey]);
    } else if (category === 'shiftIn') {
      text = this._pick(`in_${personaId}`, BARK_LINES.shiftIn[personaId]);
    } else if (category === 'event' && subkey) {
      const list = BARK_LINES.events[personaId]?.[subkey];
      text = this._pick(`ev_${personaId}_${subkey}`, list);
    }

    if (!text) return false;
    const per = PERSONAS[personaId] || PERSONAS.von;
    const dur = opts.duration ?? (opts.glitch ? 1.85 : 1.55);
    this.current = {
      personaId,
      name: per.name,
      text,
      accent: opts.glitch ? '#ff3d9a' : per.accent,
      timer: dur,
      maxTimer: dur,
      glitch: !!opts.glitch
    };
    this.cooldown = force ? 0.25 : 1.15;
    this.playVoice(personaId, sfx, !!opts.intense, !!opts.glitch);
    return true;
  }

  update(dt) {
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.current) {
      this.current.timer -= dt;
      if (this.current.timer <= 0) this.current = null;
    }
  }
}
