import { createRandom } from '../../lib/random.ts';

export interface Sample {
  /** Both coordinates run from -1 to 1. */
  x: number;
  y: number;
  /** 0 for Henry, 1 for Nami. */
  label: 0 | 1;
}

export const FIRST_LAYER = 16;
export const NEURONS = 8;

const LEARNING_RATE = 0.012;
const MOMENTUM = 0.9;
const SCALE_DECAY = 0.999;
const WEIGHT_DECAY = 0.0004;

/** Weights and biases of one fully connected layer, with the running averages Adam needs. */
class Layer {
  readonly weights: Float64Array;
  readonly gradient: Float64Array;
  private readonly average: Float64Array;
  private readonly square: Float64Array;
  readonly inputs: number;
  readonly outputs: number;

  constructor(inputs: number, outputs: number, random: () => number) {
    this.inputs = inputs;
    this.outputs = outputs;
    const size = (inputs + 1) * outputs;
    this.weights = new Float64Array(size);
    this.gradient = new Float64Array(size);
    this.average = new Float64Array(size);
    this.square = new Float64Array(size);
    const spread = Math.sqrt(6 / (inputs + outputs)) * 1.6;
    for (let i = 0; i < size; i++) this.weights[i] = (random() * 2 - 1) * spread;
  }

  /** Each output's weights sit together, with its bias last. */
  forward(input: ArrayLike<number>, output: Float64Array) {
    const stride = this.inputs + 1;
    for (let o = 0; o < this.outputs; o++) {
      let sum = this.weights[o * stride + this.inputs];
      for (let i = 0; i < this.inputs; i++) sum += this.weights[o * stride + i] * input[i];
      output[o] = sum;
    }
  }

  /** Adds this sample's gradient and writes how much each input was to blame. */
  backward(input: ArrayLike<number>, error: Float64Array, inputError?: Float64Array) {
    const stride = this.inputs + 1;
    inputError?.fill(0);
    for (let o = 0; o < this.outputs; o++) {
      for (let i = 0; i < this.inputs; i++) {
        this.gradient[o * stride + i] += error[o] * input[i];
        if (inputError) inputError[i] += error[o] * this.weights[o * stride + i];
      }
      this.gradient[o * stride + this.inputs] += error[o];
    }
  }

  /** One Adam update, then clears the gradient. */
  update(samples: number, step: number) {
    for (let i = 0; i < this.weights.length; i++) {
      const g = this.gradient[i] / samples + WEIGHT_DECAY * this.weights[i];
      this.average[i] = MOMENTUM * this.average[i] + (1 - MOMENTUM) * g;
      this.square[i] = SCALE_DECAY * this.square[i] + (1 - SCALE_DECAY) * g * g;
      const average = this.average[i] / (1 - MOMENTUM ** step);
      const square = this.square[i] / (1 - SCALE_DECAY ** step);
      this.weights[i] -= (LEARNING_RATE * average) / (Math.sqrt(square) + 1e-8);
    }
    this.gradient.fill(0);
  }
}

/**
 * Two inputs, 16 units, 8 units, one output. Small enough to train on a phone between
 * two frames, big enough to follow a spiral.
 */
export class Network {
  /** What the 8 neurons said about the last point, from -1 to 1. */
  readonly activations = new Float64Array(NEURONS);
  steps = 0;

  private readonly muted = new Array<boolean>(NEURONS).fill(false);
  private readonly input = new Float64Array(2);
  private readonly first = new Float64Array(FIRST_LAYER);
  private readonly output = new Float64Array(1);
  private readonly outputError = new Float64Array(1);
  private readonly neuronError = new Float64Array(NEURONS);
  private readonly firstError = new Float64Array(FIRST_LAYER);
  private readonly toFirst: Layer;
  private readonly toNeurons: Layer;
  private readonly toOutput: Layer;

  constructor(seed: number) {
    const random = createRandom(seed);
    this.toFirst = new Layer(2, FIRST_LAYER, random);
    this.toNeurons = new Layer(FIRST_LAYER, NEURONS, random);
    this.toOutput = new Layer(NEURONS, 1, random);
  }

  /** The chance, from 0 to 1, that this point is Nami. */
  predict(x: number, y: number): number {
    this.input[0] = x;
    this.input[1] = y;
    this.toFirst.forward(this.input, this.first);
    for (let i = 0; i < FIRST_LAYER; i++) this.first[i] = Math.tanh(this.first[i]);
    this.toNeurons.forward(this.first, this.activations);
    for (let i = 0; i < NEURONS; i++) this.activations[i] = this.muted[i] ? 0 : Math.tanh(this.activations[i]);
    this.toOutput.forward(this.activations, this.output);
    return 1 / (1 + Math.exp(-this.output[0]));
  }

  /** Learns once from every sample and returns the average loss before learning. */
  train(samples: readonly Sample[]): number {
    if (!samples.length) return 0;
    let loss = 0;
    for (const { x, y, label } of samples) {
      const guess = this.predict(x, y);
      loss -= Math.log(Math.max(label ? guess : 1 - guess, 1e-12));

      this.outputError[0] = guess - label;
      this.toOutput.backward(this.activations, this.outputError, this.neuronError);
      for (let i = 0; i < NEURONS; i++) {
        this.neuronError[i] = this.muted[i] ? 0 : this.neuronError[i] * (1 - this.activations[i] ** 2);
      }
      this.toNeurons.backward(this.first, this.neuronError, this.firstError);
      for (let i = 0; i < FIRST_LAYER; i++) this.firstError[i] *= 1 - this.first[i] ** 2;
      this.toFirst.backward(this.input, this.firstError);
    }
    this.steps++;
    for (const layer of [this.toFirst, this.toNeurons, this.toOutput]) layer.update(samples.length, this.steps);
    return loss / samples.length;
  }

  /** How hard a neuron pushed the last guess: above 0 toward Nami, below 0 toward Henry. */
  vote(neuron: number): number {
    return this.activations[neuron] * this.toOutput.weights[neuron];
  }

  isMuted(neuron: number): boolean {
    return this.muted[neuron];
  }

  /** A muted neuron always says 0 and stops learning. */
  setMuted(neuron: number, muted: boolean) {
    this.muted[neuron] = muted;
  }
}
