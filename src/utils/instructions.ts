// Consts
import { INSTRUCTION_LIMIT } from '@/consts/forms';

export const limitInstruction = (text: string) => text.slice(0, INSTRUCTION_LIMIT).replace(/[\uD800-\uDBFF]$/, '');

// Older workouts can contain longer coaching notes. Keep them intact on a routine save.
export const cleanInstruction = (text?: string) =>
  text && text.length > INSTRUCTION_LIMIT ? text : text?.trim() || undefined;

export const copyInstruction = (text?: string) => text && limitInstruction(text);
