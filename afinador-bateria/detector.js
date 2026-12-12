/*
 * Núcleo do afinador: conversão de notas, detecção de altura (YIN) e
 * detecção de ataque (onset). Sem dependências, funciona no navegador e no Node.
 */
(function (g) {
  'use strict';

  var NOMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  function freqToMidi(f) {
    return 69 + 12 * Math.log2(f / 440);
  }

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function midiToName(m) {
    var r = Math.round(m);
    return NOMES[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1);
  }

  // Diferença em centavos de f em relação a g (positivo = f mais agudo).
  function centsEntre(f, g2) {
    return 1200 * Math.log2(f / g2);
  }

  // FFT radix-2 in place (re, im: Float64Array, length power of 2).
  function fft(re, im) {
    var n = re.length;
    for (var i = 1, j = 0; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        var tr = re[i]; re[i] = re[j]; re[j] = tr;
        var ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
    }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = (-2 * Math.PI) / len;
      var wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (j = 0; j < len / 2; j++) {
          var a = i + j, b = a + len / 2;
          var xr = re[b] * cr - im[b] * ci;
          var xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
          var ncr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = ncr;
        }
      }
    }
  }

  /*
   * Frequência dominante do trecho: janela de Hann, FFT com zero-padding
   * (resolução fina) e pico mais forte na faixa minF..maxF, com
   * interpolação parabólica no log da magnitude.
   * Retorna { freq, clarity } com clarity em 0..1 (fração da energia da faixa
   * concentrada no pico), ou null.
   */
  function frequenciaDominante(buf, sr, opts) {
    opts = opts || {};
    var minF = opts.minF || 50;
    var maxF = opts.maxF || 400;
    var N = buf.length;
    var nfft = 1;
    while (nfft < N * 4) nfft <<= 1;
    var re = new Float64Array(nfft), im = new Float64Array(nfft);
    for (var i = 0; i < N; i++) {
      var w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
      re[i] = buf[i] * w;
    }
    fft(re, im);
    var kmin = Math.max(1, Math.ceil((minF * nfft) / sr));
    var kmax = Math.min(nfft / 2 - 2, Math.floor((maxF * nfft) / sr));
    if (kmax <= kmin + 2) return null;

    var pot = new Float64Array(kmax + 2);
    var total = 0, best = kmin;
    for (var k = kmin; k <= kmax + 1; k++) {
      pot[k] = re[k] * re[k] + im[k] * im[k];
    }
    for (k = kmin; k <= kmax; k++) {
      total += pot[k];
      if (pot[k] > pot[best]) best = k;
    }
    if (total <= 0) return null;

    // Interpolação parabólica sobre a magnitude (em log para precisão).
    var a = Math.log(pot[best - 1] + 1e-12);
    var b = Math.log(pot[best] + 1e-12);
    var c = Math.log(pot[best + 1] + 1e-12);
    var den = a - 2 * b + c;
    var delta = den !== 0 ? (0.5 * (a - c)) / den : 0;
    var kf = best + Math.max(-0.5, Math.min(0.5, delta));
    return {
      freq: (kf * sr) / nfft,
      clarity: Math.min(1, pot[best] / total)
    };
  }

  /*
   * Detector de ataque: marca o instante de uma batida quando a energia do
   * bloco sobe bem acima do piso de ruído. Recebe blocos em ordem.
   */
  function Onset(sr, opts) {
    opts = opts || {};
    this.sr = sr;
    this.mul = opts.mul || 6;          // quantas vezes acima do piso
    this.minRms = opts.minRms || 0.008; // ~ -42 dBFS
    this.refrac = Math.round(0.3 * sr); // 300 ms sem novo disparo
    this.piso = 0.001;
    this.ultimo = -1e9;
    this.anterior = 0;
  }

  Onset.prototype.process = function (bloco, fim) {
    var s = 0;
    for (var i = 0; i < bloco.length; i++) s += bloco[i] * bloco[i];
    var rms = Math.sqrt(s / bloco.length);
    var limiar = Math.max(this.minRms, this.piso * this.mul);
    var disparo = -1;
    if (rms > limiar && rms > this.anterior * 1.5 && fim - this.ultimo > this.refrac) {
      disparo = fim;
      this.ultimo = fim;
    }
    if (rms < limiar) {
      this.piso = Math.max(1e-5, this.piso * 0.995 + rms * 0.005);
    }
    this.anterior = rms;
    return disparo;
  };

  var api = {
    freqToMidi: freqToMidi,
    midiToFreq: midiToFreq,
    midiToName: midiToName,
    centsEntre: centsEntre,
    frequenciaDominante: frequenciaDominante,
    Onset: Onset
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else g.Afinador = api;
})(typeof self !== 'undefined' ? self : this);
