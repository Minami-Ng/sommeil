import { describe, expect, test } from 'vitest';
import {
  ajouterJours,
  dateValide,
  ecartHoraire,
  enHeure,
  enMinutes,
  heureValide,
  joursEntre,
} from './temps';

describe('heures', () => {
  test('conversion heure <-> minutes', () => {
    expect(enMinutes('07:30')).toBe(450);
    expect(enHeure(450)).toBe('07:30');
    expect(enHeure(-30)).toBe('23:30');
    expect(enHeure(1440)).toBe('00:00');
  });

  test.each(['24:00', '7:30', '12:60', '', '12h30'])('« %s » est refusée', (heure) => {
    expect(heureValide(heure)).toBe(false);
  });

  test("l'écart passe correctement minuit, dans les deux sens", () => {
    expect(ecartHoraire(enMinutes('00:20'), '23:50')).toBe(30);
    expect(ecartHoraire(enMinutes('23:30'), '00:30')).toBe(-60);
    expect(ecartHoraire(enMinutes('04:00'), '23:30')).toBe(270);
  });
});

describe('dates', () => {
  test('ajout de jours, y compris sur un changement de mois, une année bissextile et mars', () => {
    expect(ajouterJours('2026-12-31', 1)).toBe('2027-01-01');
    expect(ajouterJours('2028-03-01', -1)).toBe('2028-02-29');
    expect(ajouterJours('2026-03-28', 2)).toBe('2026-03-30');
    expect(joursEntre('2026-03-28', '2026-03-30')).toBe(2);
  });

  test('les dates impossibles sont refusées', () => {
    expect(dateValide('2026-02-28')).toBe(true);
    expect(dateValide('2026-02-30')).toBe(false);
    expect(dateValide('10/06/2026')).toBe(false);
  });
});
