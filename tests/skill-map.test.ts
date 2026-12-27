import assert from 'node:assert/strict';
import test from 'node:test';
import { jobs } from '../src/data/experience.ts';
import { projects } from '../src/data/projects.ts';
import { skillGroups, skillUses } from '../src/data/skills.ts';
import { placesUsing } from '../src/features/skill-map/matches.ts';

const allSkills = skillGroups.flatMap((group) => group.skills);

test('every project and every job is on the map exactly once', () => {
  assert.deepEqual(skillUses.flatMap((use) => use.project ?? []).sort(), projects.map((project) => project.slug).sort());
  assert.deepEqual(skillUses.flatMap((use) => use.job ?? []).sort(), jobs.map((job) => job.title).sort());
});

test('a job that links to a project page is the same work as that project', () => {
  for (const job of jobs) {
    const slug = job.text.match(/\/projects\/([\w-]+)\.html/)?.[1];
    assert.equal(skillUses.find((use) => use.job === job.title)?.project, slug, job.title);
  }
});

test('places only name skills from the toolbox, once each', () => {
  for (const use of skillUses) {
    const name = use.project ?? use.job;
    assert.equal(new Set(use.skills).size, use.skills.length, name);
    for (const skill of use.skills) assert.ok(allSkills.includes(skill), `${name}: ${skill}`);
  }
});

test('a skill finds the places that list it, by its full name', () => {
  const places = [{ skills: ['JavaScript'] }, { skills: ['Java', 'SQL'] }, { skills: ['Java'] }];
  assert.deepEqual(placesUsing('Java', places), [1, 2]);
  assert.deepEqual(placesUsing('Rust', places), []);
});
