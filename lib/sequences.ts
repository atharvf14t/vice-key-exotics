export type Variant = {
  frames: number;
  src: string;
  stops: number[];
  w: number;
  h: number;
};

export type Sequence = { stages: string[]; lg: Variant; sm: Variant };

const variants = (name: string, frames: number, stops: number[]) => ({
  lg: { frames, src: `/build/${name}/lg/{i}.jpg`, stops, w: 1440, h: 810 },
  sm: { frames, src: `/build/${name}/sm/{i}.jpg`, stops, w: 720, h: 1280 },
});

const carStops = [0, 62, 123, 184, 245];

export const sequences: Record<string, Sequence> = {
  aventador: { stages: ["parked", "doors", "walkaround", "driver_door", "seat"], ...variants("aventador", 246, carStops) },
  ferrari: { stages: ["parked", "doors", "walkaround", "driver_door", "seat"], ...variants("ferrari", 246, carStops) },
  cullinan: { stages: ["parked", "doors", "walkaround", "driver_door", "seat"], ...variants("cullinan", 246, carStops) },
  mclaren: { stages: ["parked", "doors", "cabin", "seat"], ...variants("mclaren", 185, [0, 62, 123, 184]) },
  tray: { stages: ["tray", "keys"], ...variants("tray", 62, [0, 61]) },
};
