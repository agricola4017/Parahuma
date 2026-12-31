import { PERSONAS } from './personas.js';

// The Understudy voice barks.
// BITMAP_FONT omits apostrophes, percent, multiply, and parentheses - keep all strings clean.
// Categories supported by BarkDirector.trigger: shiftIn, interrupt, sceneSteal, fracture, event.
const BARK_LINES = {
  shiftIn: {
    snip: ['ARMS UP. BE BRAVE.', 'THIS PART WAS EXTRA.', 'I KEPT THE OLD YOU.', 'HOLD STILL. ALMOST DONE.', 'TAKING IN THE WAIST.'],
    rig: ['I BET YOUR KNEES.', 'YOU OWE ME A TUESDAY.', 'RELAX. ITS YOUR LIFE.', 'GOOD ODDS ON YOUR NAME.', 'DOUBLE OR YOUR MEMORY.'],
    von: ['SOMEONE HANDLE THAT.', 'I DID NOT FLINCH.', 'HANDS? WHAT HANDS.', 'POCKETS STAY BUTTONED.', 'LOOK AT THEM. NOT ME.']
  },
  interrupt: {
    von_snip: ['COLD HANDS, BOSS?', 'STOP HIDING THOSE FINGERS.', 'YOUR CUFFS ARE SHAKING.'],
    rig_snip: ['QUIT PAWNING MY SLEEVES.', 'THAT MEMORY WAS FITTED.', 'LEAVE THEIR SPARE PARTS.'],
    snip_rig: ['WHOSE SKIN IS THAT?', 'RETURN THE OLD VOICE.', 'PUT THE NEEDLE DOWN.'],
    von_rig: ['SHAKY ODDS, YOUR GRACE.', 'TEN ON A FLINCH.', 'STEADY HANDS COST EXTRA.'],
    snip_von: ['BURN THAT SCRAP HEAP.', 'DO NOT MEASURE MY WRISTS.', 'DO NOT TOUCH THE HEM.'],
    rig_von: ['NEVER WAGER MY COAT.', 'SETTLE THAT TAB OUTSIDE.', 'LEAVE THEM A THURSDAY.']
  },
  // Triggered when the third persona barges in on a Heat 3 shift
  sceneSteal: {
    snip: ['SCENE STEAL! MY FITTING!', 'THREE ON STAGE? HOLD STILL.'],
    rig: ['SCENE STEAL! MY POT NOW.', 'SIDE BET ON WHO BLINKS.'],
    von: ['SCENE STEAL! MY BOX. OUT.', 'DO NOT LOOK AT MY HANDS.']
  },
  fracture: [
    'WAIT. WHO IS IN THE COAT?',
    'STOP SHARING MY POCKETS.',
    'WHO BET MY LEFT HAND?!',
    'ALL THREE? CUE THE LIGHTS!',
    'GIVE BACK MY TUESDAY!'
  ],
  events: {
    snip: {
      overdrive: ['FINAL ALTERATIONS!', 'DO NOT LOOK AT THE FLOOR.'],
      counter: ['WRONG SIZE, DEAR.', 'I FIXED THAT FOR YOU.'],
      hurt: ['CAREFUL. THAT TEARS.', 'MIND THE LINING!'],
      garrote: ['BACK ON THE FORM.', 'ARMS UP, SWEETHEART.'],
      bossBreak: ['TIME FOR YOUR FITTING!', 'SO MUCH EXTRA CLOTH.'],
      bossPhase2: ['ANOTHER DRAFT? POOR THING.']
    },
    rig: {
      overdrive: ['I BET THE WHOLE HOUSE!', 'NO REFUNDS ON YOUR PULSE.'],
      counter: ['I BOUGHT THAT SWING.', 'NICE TELL. YOU OWE ME.'],
      jackpot: ['PAID FROM YOUR POCKET.', 'SEVEN. YOUR LUCK, MY CUT.'],
      bankShot: ['CALLED IT. MY COMMISSION.', 'OFF THE RAIL. PAY UP.'],
      hurt: ['HEY, I JUST PAWNED THAT!', 'BRUISES HURT THE RESALE.'],
      bossBreak: ['BOX OFFICE TAKES ALL!', 'PUT IT ON THEIR TAB.'],
      bossPhase2: ['NEW SHOE. SAME DEBT.']
    },
    von: {
      overdrive: ['OUT OF MY SIGHT, ALL OF YOU!', 'MY HANDS STAYED DOWN.'],
      counter: ['HOW DREADFULLY LOUD.', 'DO NOT STARTLE ME.'],
      shatter: ['SWEEP THAT UP AT ONCE.', 'NEAT. I HARDLY MOVED.'],
      jackpot: ['KEEP THE NOISE DOWN.', 'HOW TACKY. PUT IT AWAY.'],
      hurt: ['MY POCKETS! NO!', 'WHO ALLOWED THAT?!'],
      bossBreak: ['NOW STOP STARING.', 'FINALLY. SOME QUIET.'],
      bossPhase2: ['MORE NOISE? DISMISSED.']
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
    } else if (category === 'sceneSteal') {
      text = this._pick(`steal_${personaId}`, BARK_LINES.sceneSteal[personaId]);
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

  // `busy` holds the line back a while: it is not drawn until there is a quiet moment
  update(dt, busy = false) {
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.current) {
      if (busy && (this.current.held = (this.current.held || 0) + dt) < 4) return;
      this.current.timer -= dt;
      if (this.current.timer <= 0) this.current = null;
    }
  }
}
