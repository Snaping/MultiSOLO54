#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import os
import sys
import random
from music21 import stream, note, chord, meter, tempo, instrument

sys.stdout.reconfigure(encoding='utf-8')

class MusicComposer:
    def __init__(self):
        self.scales = {
            'C大调音阶': ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
            'G大调音阶': ['G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F#4', 'G4'],
            'D大调音阶': ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'],
            'A小调音阶': ['A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4'],
            'E小调音阶': ['E4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5']
        }
        
        self.chords = {
            'C大调': ['C', 'Dm', 'Em', 'F', 'G', 'Am'],
            'G大调': ['G', 'Am', 'Bm', 'C', 'D', 'Em'],
            'D大调': ['D', 'Em', 'F#m', 'G', 'A', 'Bm'],
            'A小调': ['Am', 'Dm', 'Em', 'F', 'C', 'G'],
            'E小调': ['Em', 'Am', 'Bm', 'G', 'D', 'C']
        }

    def generate_melody(self, scale_name='C大调音阶', length=32, tempo_bpm=120):
        s = stream.Stream()
        s.append(tempo.MetronomeMark(number=tempo_bpm))
        s.append(meter.TimeSignature('4/4'))
        s.append(instrument.Piano())
        
        scale = self.scales.get(scale_name, self.scales['C大调音阶'])
        
        for _ in range(length):
            duration = random.choice([0.5, 1.0, 1.0, 2.0])
            pitch = random.choice(scale)
            n = note.Note(pitch)
            n.quarterLength = duration
            n.volume.velocity = random.randint(60, 90)
            s.append(n)
        
        return s

    def generate_accompaniment(self, key_name='C大调', length=16):
        s = stream.Stream()
        s.append(meter.TimeSignature('4/4'))
        s.append(instrument.ElectricBass())
        
        chords_list = self.chords.get(key_name, self.chords['C大调'])
        
        for _ in range(length):
            chord_name = random.choice(chords_list)
            c = chord.Chord(self._get_chord_notes(chord_name))
            c.quarterLength = 2.0
            c.volume.velocity = 50
            s.append(c)
        
        return s

    def _get_chord_notes(self, chord_name):
        chord_map = {
            'C': ['C3', 'E3', 'G3'],
            'Dm': ['D3', 'F3', 'A3'],
            'Em': ['E3', 'G3', 'B3'],
            'F': ['F3', 'A3', 'C4'],
            'G': ['G3', 'B3', 'D4'],
            'Am': ['A3', 'C4', 'E4'],
            'Bm': ['B3', 'D4', 'F#4'],
            'F#m': ['F#3', 'A3', 'C#4']
        }
        return chord_map.get(chord_name, ['C3', 'E3', 'G3'])

    def compose_full_song(self, scale_name='C大调音阶', key_name='C大调', tempo_bpm=120):
        melody = self.generate_melody(scale_name, length=32, tempo_bpm=tempo_bpm)
        accompaniment = self.generate_accompaniment(key_name, length=16)
        
        full_score = stream.Score()
        melody_part = stream.Part(melody)
        melody_part.id = 'Melody'
        accompaniment_part = stream.Part(accompaniment)
        accompaniment_part.id = 'Accompaniment'
        
        full_score.append(melody_part)
        full_score.append(accompaniment_part)
        
        return full_score

    def save_midi(self, score, filename="output.mid"):
        os.makedirs("output", exist_ok=True)
        filepath = os.path.join("output", filename)
        score.write('midi', fp=filepath)
        return filepath

    def midi_to_wav(self, midi_path, wav_path=None):
        try:
            from midi2audio import FluidSynth
            if wav_path is None:
                wav_path = midi_path.replace('.mid', '.wav')
            fs = FluidSynth()
            fs.midi_to_audio(midi_path, wav_path)
            return wav_path
        except Exception as e:
            print(f"转换WAV失败: {e}")
            return midi_path
