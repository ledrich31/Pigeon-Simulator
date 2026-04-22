import { Entity, Food, Human, Pigeon, Point, SimSettings, SimStats, EnvironmentObject, Car } from './types';

export class SimulationEngine {
  humans: Human[] = [];
  pigeons: Pigeon[] = [];
  cars: Car[] = [];
  food: Food[] = [];
  envObjects: EnvironmentObject[] = [];
  settings: SimSettings;
  stats: SimStats = {
    interactions: 0,
    successfulScavenges: 0,
    averageProximity: 0,
    fleeCount: 0,
  };
  
  width: number = 800;
  height: number = 600;
  
  private lastUpdate: number = 0;

  constructor(settings: SimSettings) {
    this.settings = settings;
    this.init();
  }

  private init() {
    this.humans = [];
    this.pigeons = [];
    this.food = [];
    this.envObjects = [];
    
    // Create sidewalk objects (Trash cans and Benches)
    const sidewalkHeight = this.height * 0.25;
    const areas = [
        { y: sidewalkHeight * 0.5, type: 'top' },
        { y: this.height - sidewalkHeight * 0.5, type: 'bottom' }
    ];

    areas.forEach(area => {
        for (let i = 0; i < 3; i++) {
            const x = (this.width / 4) * (i + 1) + (Math.random() - 0.5) * 50;
            const isTrash = Math.random() > 0.5;
            this.envObjects.push({
                id: `env-${area.type}-${i}`,
                type: isTrash ? 'trashcan' : 'bench',
                position: { x, y: area.y },
                width: isTrash ? 20 : 50,
                height: isTrash ? 20 : 30,
            });
        }
    });

    for (let i = 0; i < this.settings.humanDensity; i++) {
        this.spawnHuman();
    }
    
    for (let i = 0; i < this.settings.pigeonDensity; i++) {
        this.spawnPigeon();
    }

    // Spawn exactly two cars (one for each lane)
    this.spawnCar(true);  // Right-bound lane
    this.spawnCar(false); // Left-bound lane
  }

  updateSettings(settings: SimSettings) {
    this.settings = settings;
    while (this.humans.length < settings.humanDensity) this.spawnHuman();
    while (this.humans.length > settings.humanDensity) this.humans.pop();
    while (this.pigeons.length < settings.pigeonDensity) this.spawnPigeon();
    while (this.pigeons.length > settings.pigeonDensity) this.pigeons.pop();
  }

  private spawnHuman() {
    const id = Math.random().toString(36).substr(2, 9);
    this.humans.push({
      id,
      type: 'human',
      position: { x: Math.random() * this.width, y: Math.random() * this.height },
      velocity: { x: (Math.random() - 0.5) * 0.4, y: (Math.random() - 0.5) * 0.15 }, // Even slower humans
      radius: 12,
      socialVibe: 0.5,
    });
  }

  private spawnPigeon() {
    const id = Math.random().toString(36).substr(2, 9);
    this.pigeons.push({
      id,
      type: 'pigeon',
      position: { x: Math.random() * this.width, y: Math.random() * this.height },
      velocity: { x: (Math.random() - 0.5) * 0.5, y: (Math.random() - 0.5) * 0.5 }, // Even slower pigeons
      radius: 6,
      fearLevel: 0.5,
    });
  }

  private spawnCar(isGoingRight: boolean) {
    const id = Math.random().toString(36).substr(2, 9);
    const colors = ['#fde047', '#dc2626', '#2563eb', '#16a34a', '#d97706'];
    
    // Lane 1 (Upper) goes Left, Lane 2 (Lower) goes Right
    const laneY = isGoingRight ? this.height * 0.625 : this.height * 0.375;
    const speed = 0.5; // Law-abiding slow speed
    
    this.cars.push({
      id,
      type: 'car',
      position: { x: isGoingRight ? -100 : this.width + 100, y: laneY },
      velocity: { x: isGoingRight ? speed : -speed, y: 0 },
      radius: 40,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }

  update(timestamp: number) {
    if (!this.lastUpdate) this.lastUpdate = timestamp;
    const dt = (timestamp - this.lastUpdate) / 16; 
    this.lastUpdate = timestamp;

    // Handle Food Spawning
    if (Math.random() < this.settings.foodSpawnRate) {
        this.spawnFood();
    }

    this.humans.forEach(h => {
        h.position.x += h.velocity.x * dt;
        h.position.y += h.velocity.y * dt;
        
        // Humans mainly stay on sidewalks (Top 25% or Bottom 25%)
        const sidewalkY = this.height * 0.25;
        if (h.position.y > sidewalkY && h.position.y < this.height - sidewalkY) {
            // Steering human back to sidewalk if they drift
            h.velocity.y += (h.position.y < this.height / 2 ? -0.02 : 0.02);
        }

        this.keepInBounds(h);
    });

    // Update Cars
    this.cars.forEach(car => {
        car.position.x += car.velocity.x * dt;
        
        // Wrap cars and change color on respawn for variety
        if (car.position.x > this.width + 150 && car.velocity.x > 0) {
            car.position.x = -150;
            const colors = ['#fde047', '#dc2626', '#2563eb', '#16a34a', '#d97706'];
            car.color = colors[Math.floor(Math.random() * colors.length)];
        }
        if (car.position.x < -150 && car.velocity.x < 0) {
            car.position.x = this.width + 150;
            const colors = ['#fde047', '#dc2626', '#2563eb', '#16a34a', '#d97706'];
            car.color = colors[Math.floor(Math.random() * colors.length)];
        }
    });

    this.pigeons.forEach(p => {
        // 1. Check for nearby threats (Humans & Cars)
        let nearestThreatDist = Infinity;
        let nearestThreatPos: Point | null = null;
        
        this.humans.forEach(h => {
            const d = this.dist(p.position, h.position);
            if (d < nearestThreatDist) {
                nearestThreatDist = d;
                nearestThreatPos = h.position;
            }
        });

        this.cars.forEach(c => {
            const d = this.dist(p.position, c.position);
            if (d < nearestThreatDist) {
                nearestThreatDist = d;
                nearestThreatPos = c.position;
            }
        });

        // 2. Flee if threat is close
        if (nearestThreatDist < 90) {
            const dx = p.position.x - nearestThreatPos!.x;
            const dy = p.position.y - nearestThreatPos!.y;
            const angle = Math.atan2(dy, dx);
            p.velocity.x = Math.cos(angle) * 1.2; // Even slower flee
            p.velocity.y = Math.sin(angle) * 1.2;
            this.stats.fleeCount++;
        } else {
            // 3. Search for food
            let nearestFood: Food | null = null;
            let foodDist = Infinity;
            this.food.forEach(f => {
                const d = this.dist(p.position, f.position);
                if (d < foodDist) {
                    foodDist = d;
                    nearestFood = f;
                }
            });

            if (nearestFood && foodDist < 120) {
                const dx = nearestFood.position.x - p.position.x;
                const dy = nearestFood.position.y - p.position.y;
                const angle = Math.atan2(dy, dx);
                p.velocity.x = Math.cos(angle) * 0.5; // Slower scavenge
                p.velocity.y = Math.sin(angle) * 0.5;

                // Eat if reached
                if (foodDist < 5) {
                    this.food = this.food.filter(f => f.id !== nearestFood!.id);
                    this.stats.successfulScavenges++;
                }
            } else {
                // Idle wandering
                if (Math.random() < 0.01) {
                    p.velocity.x = (Math.random() - 0.5) * 0.4;
                    p.velocity.y = (Math.random() - 0.5) * 0.4;
                }
            }
        }

        p.position.x += p.velocity.x * dt;
        p.position.y += p.velocity.y * dt;
        this.keepInBounds(p);
    });

    this.trackStats();
  }

  private spawnFood() {
      if (this.envObjects.length === 0) return;
      
      // Select a random environment object to spawn food near (like a trash can or bench)
      const anchor = this.envObjects[Math.floor(Math.random() * this.envObjects.length)];
      if (anchor.type === 'storefront') return; // Don't spawn inside stores

      const offsetX = (Math.random() - 0.5) * 40;
      const offsetY = 10 + Math.random() * 20;
      
      const foodTypes: Array<'bread' | 'pizza' | 'bagel' | 'donut'> = ['bread', 'pizza', 'bagel', 'donut'];
      
      this.food.push({
          id: Math.random().toString(36).substr(2, 9),
          type: 'food',
          foodType: foodTypes[Math.floor(Math.random() * foodTypes.length)],
          position: { 
              x: anchor.position.x + offsetX, 
              y: anchor.position.y + offsetY 
          },
          velocity: { x: 0, y: 0 },
          radius: 4,
      });
  }

  private trackStats() {
      // Calculate interactions (pigeons near humans)
      let interactions = 0;
      let totalDist = 0;
      let peerCount = 0;
      this.pigeons.forEach(p => {
          this.humans.forEach(h => {
              const d = this.dist(p.position, h.position);
              totalDist += d;
              peerCount++;
              if (d < 40) interactions++;
          });
      });
      this.stats.interactions += interactions;
      if (peerCount > 0) {
          const avg = totalDist / peerCount;
          this.stats.averageProximity = this.stats.averageProximity === 0 ? avg : (this.stats.averageProximity * 0.99 + avg * 0.01);
      }
  }

  private dist(p1: Point, p2: Point) {
    return Math.sqrt((p1.x - p2.x)**2 + (p1.y - p2.y)**2);
  }

  private keepInBounds(e: Entity) {
      if (e.position.x < 0) e.position.x = this.width;
      if (e.position.x > this.width) e.position.x = 0;
      if (e.position.y < 0) e.position.y = this.height;
      if (e.position.y > this.height) e.position.y = 0;
  }
}
