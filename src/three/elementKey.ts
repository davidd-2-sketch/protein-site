/*
  elementKey.ts — legend items saying what each atom color means ("Carbon", "Oxygen"…),
  for the elements in a model, in the order students meet them.
*/
import { elementStyle } from './elements'

const ORDER = ['C', 'H', 'O', 'N', 'S', 'F', 'Cl', 'Br', 'I', 'P']

export function elementKey(elements: Iterable<string>): { label: string; color: string }[] {
  const set = new Set(elements)
  return ORDER.filter((e) => set.has(e)).map((e) => ({ label: elementStyle(e).name, color: elementStyle(e).color }))
}
