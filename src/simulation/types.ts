export interface Point {
  x: number;
  y: number;
}

export type EntityType = 'human' | 'pigeon' | 'food' | 'car';

export interface Entity {
  id: string;
  type: EntityType;
  position: Point;
  velocity: Point;
  radius: number;
}

export interface Car extends Entity {
  type: 'car';
  color: string;
}

export interface Human extends Entity {
  type: 'human';
  socialVibe: number;
}

export interface Pigeon extends Entity {
  type: 'pigeon';
  fearLevel: number;
}

export interface Food extends Entity {
  type: 'food';
  foodType: 'bread' | 'pizza' | 'bagel' | 'donut';
}

export interface EnvironmentObject {
  id: string;
  type: 'bench' | 'trashcan' | 'storefront';
  position: Point;
  width: number;
  height: number;
}

export interface SimSettings {
  humanDensity: number;
  pigeonDensity: number;
  foodSpawnRate: number;
}

export interface SimStats {
  interactions: number;
  successfulScavenges: number;
  averageProximity: number;
  fleeCount: number;
}
