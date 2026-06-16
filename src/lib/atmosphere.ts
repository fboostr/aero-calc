/**
 * US Standard Atmosphere 1976（0–86 km，7 个分层）。
 *
 * 模型按位势高度 H 分层定义；输入几何高度 z 时先换算为位势高度。
 * T/p/ρ 使用标准空气常数计算（这是模型的固定定义，不随全局 γ/R 改变）；
 * 声速 a 默认用标准空气 γ=1.4。
 */

const G0 = 9.80665 // 标准重力加速度 [m/s²]
const R_AIR = 287.05287 // 空气气体常数 [J/(kg·K)]
const GAMMA_AIR = 1.4
const R_EARTH = 6356766 // 有效地球半径 [m]

/** 几何高度上限 [m]（对应位势高度约 84.852 km，模型最高层顶） */
export const Z_MAX = 86000

interface Layer {
  /** 层底位势高度 H_b [m] */
  H: number
  /** 层底温度 T_b [K] */
  T: number
  /** 温度梯度 L [K/m]（0 表示等温层） */
  L: number
  /** 层底压力 p_b [Pa]（标准表定义值） */
  p: number
}

// 7 个分层，基准量按 US Std Atmosphere 1976 标准表。
const LAYERS: Layer[] = [
  { H: 0, T: 288.15, L: -0.0065, p: 101325 },
  { H: 11000, T: 216.65, L: 0.0, p: 22632.06 },
  { H: 20000, T: 216.65, L: 0.001, p: 5474.889 },
  { H: 32000, T: 228.65, L: 0.0028, p: 868.0187 },
  { H: 47000, T: 270.65, L: 0.0, p: 110.9063 },
  { H: 51000, T: 270.65, L: -0.0028, p: 66.93887 },
  { H: 71000, T: 214.65, L: -0.002, p: 3.956420 },
]

export interface AtmosphereState {
  /** 几何高度 z [m] */
  altitude: number
  /** 位势高度 H [m] */
  geopotential: number
  /** 温度 T [K] */
  T: number
  /** 压力 p [Pa] */
  p: number
  /** 密度 ρ [kg/m³] */
  rho: number
  /** 声速 a [m/s] */
  a: number
}

/** 几何高度 z → 位势高度 H [m] */
export function geopotentialHeight(z: number): number {
  return (R_EARTH * z) / (R_EARTH + z)
}

/** 位势高度 H → 几何高度 z [m] */
export function geometricHeight(H: number): number {
  return (R_EARTH * H) / (R_EARTH - H)
}

function layerFor(H: number): Layer {
  let layer = LAYERS[0]
  for (let i = 0; i < LAYERS.length; i++) {
    if (H >= LAYERS[i].H) layer = LAYERS[i]
    else break
  }
  return layer
}

/** 按位势高度 H [m] 计算大气状态（温度、压力、密度、声速）。 */
export function atmosphereAtGeopotential(H: number): Omit<AtmosphereState, 'altitude' | 'geopotential'> {
  const { H: Hb, T: Tb, L, p: pb } = layerFor(H)
  const T = Tb + L * (H - Hb)
  let p: number
  if (Math.abs(L) < 1e-12) {
    // 等温层：p = p_b · exp(-g0 (H - H_b) / (R T_b))
    p = pb * Math.exp((-G0 * (H - Hb)) / (R_AIR * Tb))
  } else {
    // 梯度层：p = p_b · (T / T_b)^(-g0 / (L R))
    p = pb * Math.pow(T / Tb, -G0 / (L * R_AIR))
  }
  const rho = p / (R_AIR * T)
  const a = Math.sqrt(GAMMA_AIR * R_AIR * T)
  return { T, p, rho, a }
}

/** 按几何高度 z [m] 计算标准大气状态。 */
export function atmosphere(z: number): AtmosphereState {
  const H = geopotentialHeight(z)
  const s = atmosphereAtGeopotential(H)
  return { altitude: z, geopotential: H, ...s }
}
