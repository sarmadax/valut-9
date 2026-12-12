export type TileKind = 'wall' | 'floor' | 'shadow' | 'closet' | 'vault' | 'camera_mount';

export interface DoorState {
  id: string;
  tileX: number;
  tileY: number;
  color: 'red' | 'blue' | 'keypad' | 'gate';
  open: boolean;
  closeTimer: number;
}

export class Grid {
  public readonly width: number;
  public readonly height: number;
  private readonly tiles: TileKind[];
  private readonly doorLookup: Map<number, DoorState> = new Map();

  constructor(width: number, height: number, initialTiles: TileKind[]) {
    this.width = width;
    this.height = height;
    this.tiles = initialTiles;
  }

  public inBounds(tx: number, ty: number): boolean {
    return tx >= 0 && tx < this.width && ty >= 0 && ty < this.height;
  }

  public getTile(tx: number, ty: number): TileKind {
    if (!this.inBounds(tx, ty)) return 'wall';
    return this.tiles[ty * this.width + tx];
  }

  public registerDoor(door: DoorState): void {
    this.doorLookup.set(door.tileY * this.width + door.tileX, door);
  }

  public getDoorAt(tx: number, ty: number): DoorState | undefined {
    if (!this.inBounds(tx, ty)) return undefined;
    return this.doorLookup.get(ty * this.width + tx);
  }

  /** Solid blocks movement (walls, closed doors, vault pedestal, wall-mounted cameras) */
  public isSolid(tx: number, ty: number, ignoreDoors = false): boolean {
    if (!this.inBounds(tx, ty)) return true;
    const t = this.tiles[ty * this.width + tx];
    if (t === 'wall' || t === 'vault' || t === 'camera_mount') return true;
    if (!ignoreDoors) {
      const door = this.doorLookup.get(ty * this.width + tx);
      if (door && !door.open) return true;
    }
    return false;
  }

  /** Opaque blocks line-of-sight and sound propagation */
  public isOpaque(tx: number, ty: number): boolean {
    if (!this.inBounds(tx, ty)) return true;
    const t = this.tiles[ty * this.width + tx];
    if (t === 'wall' || t === 'camera_mount') return true;
    const door = this.doorLookup.get(ty * this.width + tx);
    if (door && !door.open && door.color !== 'gate') {
      return true;
    }
    return false;
  }

  public isShadow(tx: number, ty: number): boolean {
    return this.getTile(tx, ty) === 'shadow';
  }

  public isCloset(tx: number, ty: number): boolean {
    return this.getTile(tx, ty) === 'closet';
  }
}
