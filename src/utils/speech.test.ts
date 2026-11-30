import test from 'node:test';
import assert from 'node:assert/strict';
import { extractTranscriptFromResults, translateSpeechError } from './speech';

test('extractTranscriptFromResults extracts interim and final segments from event.results', () => {
  const interimResults = {
    length: 1,
    0: { isFinal: false, 0: { transcript: '  build a personal ' } },
  };
  const extractedInterim = extractTranscriptFromResults(interimResults);
  assert.equal(extractedInterim.transcript, 'build a personal');
  assert.equal(extractedInterim.hasFinal, false);
  assert.equal(extractedInterim.resultCount, 1);

  const multiResults = {
    length: 2,
    0: { isFinal: true, 0: { transcript: 'create a' } },
    1: { isFinal: true, 0: { transcript: 'personal expense tracker' } },
  };
  const extractedFinal = extractTranscriptFromResults(multiResults);
  assert.equal(extractedFinal.transcript, 'create a personal expense tracker');
  assert.equal(extractedFinal.finalTranscript, 'create a personal expense tracker');
  assert.equal(extractedFinal.hasFinal, true);
  assert.equal(extractedFinal.resultCount, 2);

  const mixedResults = {
    length: 2,
    0: { isFinal: true, 0: { transcript: 'create a' } },
    1: { isFinal: false, 0: { transcript: 'task' } },
  };
  const extractedMixed = extractTranscriptFromResults(mixedResults);
  assert.equal(extractedMixed.transcript, 'create a task');
  assert.equal(extractedMixed.hasFinal, false);
});

test('extractTranscriptFromResults supports SpeechRecognitionResultList item() accessors', () => {
  const itemBased = {
    length: 1,
    item: (idx: number) =>
      idx === 0
        ? {
            isFinal: true,
            item: (altIdx: number) =>
              altIdx === 0 ? { transcript: 'build attendance app' } : { transcript: '' },
          }
        : undefined!,
  };
  const extracted = extractTranscriptFromResults(itemBased);
  assert.equal(extracted.transcript, 'build attendance app');
  assert.equal(extracted.hasFinal, true);
});

test('translateSpeechError preserves exact error code in message', () => {
  assert.ok(translateSpeechError('not-allowed').includes('not-allowed'));
  assert.ok(translateSpeechError('no-speech').includes('no-speech'));
  assert.ok(translateSpeechError('network', 'upstream timeout').includes('network'));
  assert.ok(translateSpeechError('network', 'upstream timeout').includes('upstream timeout'));
});
