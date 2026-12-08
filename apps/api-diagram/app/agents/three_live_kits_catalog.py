"""On-demand Three-Live engineering kits catalog & prompt guidance builder.

Provides verified constructor signatures from `three-live@1.5.1` (`cad`,
`electronics`, `mechanical`, `industrial`, `architecture`, `science`,
`procedural`) so the LLM receives rich, exact parametric building blocks on
demand without bloating the core `SYSTEM_PROMPT`.
"""

from __future__ import annotations

from dataclasses import dataclass
import re


@dataclass(frozen=True)
class KitCatalogSpec:
    """Metadata, matching patterns, and verified API documentation for one kit."""

    kit_id: str
    namespace: str
    short_summary: str
    cjk_keywords: tuple[str, ...]
    ascii_patterns: tuple[str, ...]
    guidance: str


_KIT_SPECS: tuple[KitCatalogSpec, ...] = (
    KitCatalogSpec(
        kit_id="cad",
        namespace="THREE.{Shape, Path, ExtrudeGeometry, LoftGeometry, SweepGeometry, HelixGeometry, PatternInstancer, TextGeometry, CSG}",
        short_summary="2D轮廓/倒角挤出/放样/扫掠/阵列/布尔开孔",
        cjk_keywords=(),
        ascii_patterns=(),
        guidance="""### CAD Precision & CSG Booleans (`THREE.*` directly)
- `new THREE.Shape()` / `new THREE.Path()`: `.moveTo(x, y)`, `.lineTo(x, y)`, `.quadraticCurveTo(cpx, cpy, x, y)`, `.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)`, `.absarc(x, y, r, startAngle, endAngle, clockwise)`, `.closePath()`, `shape.holes.push(holePath)`.
- `new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, steps: 1, curveSegments: 12 })` — extrudes along `+Z`; rotate `mesh.rotation.x = -Math.PI / 2` to extrude upward along `+Y`.
- `new THREE.LoftGeometry(profiles, { axis: "y", height: 0.8, origin: "bottom" | "center", interpolation: "linear" | "smooth", steps: 24, profileSegments: 48, openTop: false, wallThickness: 0 })` — `profiles` items can be `THREE.Shape`, `[[x, y], ...]`, or `{ shape, y, scale, twist, translate }`.
- `new THREE.SweepGeometry(shape, curveOrPoints, { steps: 48, curveSegments: 12, scale: 1, twist: 0, caps: true })` & `new THREE.HelixGeometry({ radius: 0.2, topRadius: 0.2, pitch: 0.12, turns: 4, tubeRadius: 0.02, radialSegments: 10 })`.
- `new THREE.PatternInstancer(geometry, material, { mode: "linear" | "grid" | "circular" | "curve", count, direction, step, spacing, counts, radius, axis, path, colors })` — returns a `THREE.InstancedMesh` (ideal for cooling fins, rivets, pins, LED grids).
- `new THREE.TextGeometry(text, { size: 0.12, depth: 0.02, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, center: true })` (ASCII stroke font, <= 128 chars).
- **CSG Boolean Cutouts (`THREE.CSG`) — IMPORTANT SAFE USAGE**:
  - `THREE.CSG.subtract(baseMesh, cutterMesh)`, `THREE.CSG.union(meshA, meshB)`, `THREE.CSG.intersect(meshA, meshB)` **MUST receive two `THREE.Mesh` instances** (NOT raw Geometries!) and **return a new `THREE.Mesh`** inheriting `baseMesh.material`.
  - Position/rotate/scale `baseMesh` and `cutterMesh` BEFORE calling `THREE.CSG.subtract(baseMesh, cutterMesh)`. Keep combined CSG triangles <= 8,192 (use `16–24` radialSegments on cutters).""",
    ),
    KitCatalogSpec(
        kit_id="electronics",
        namespace="THREE.Electronics.{PcbBoardGeometry, EnclosureGeometry, HeatsinkGeometry, IcPackageGeometry, ConnectorGeometry, PinHeaderGeometry, StandoffSpacerGeometry, DiscreteComponentGeometry, DinRailGeometry}",
        short_summary="PCB/封装芯片/散热片/壳体开孔/连接器/铜柱/导轨",
        cjk_keywords=(
            "电子",
            "电路",
            "电路板",
            "主板",
            "开发板",
            "单片机",
            "芯片",
            "处理器",
            "显卡",
            "控制器",
            "机箱",
            "机壳",
            "外壳",
            "散热",
            "散热器",
            "散热片",
            "连接器",
            "接口",
            "排针",
            "铜柱",
            "电容",
            "晶振",
            "电阻",
            "传感器",
            "模组",
            "显示屏",
            "箱体",
            "驱动板",
            "电源",
            "路由器",
            "交换机",
            "服务器",
            "机柜",
            "导轨",
        ),
        ascii_patterns=(
            r"\bTHREE\s*\.\s*Electronics\b",
            r"\bpcb\b",
            r"\becad\b",
            r"\bic\b",
            r"\bmcu\b",
            r"\bsoc\b",
            r"\bfpga\b",
            r"\bgpu\b",
            r"\bcpu\b",
            r"\barduino\b",
            r"\besp32\b",
            r"\braspberry\b",
            r"\bheatsink\b",
            r"\benclosure\b",
            r"\bconnector\b",
            r"\busb\b",
            r"\bhdmi\b",
            r"\brj45\b",
            r"\bjst\b",
            r"\bstandoff\b",
            r"\bpin\s*header\b",
            r"\bled\b",
            r"\bplc\b",
            r"\bdin\b",
            r"\belectronics\b",
            r"\bhardware\b",
            r"\bcircuit\b",
        ),
        guidance="""### Electronics Kit (`THREE.Electronics.*`)
- **Scale & Unit Rule (CRITICAL)**: Kit defaults (`scale: 1`) are real meters (e.g., `0.08m` PCB). For crisp `2.2–3.6m` studio displays, **pass `scale: 12..30`** together with explicit dimensions (`width`, `length`, `height`, `thickness`) because internal min/max clamps scale with `scale`.
- `new THREE.Electronics.PcbBoardGeometry({ scale: 15, width: 1.4, length: 0.95, thickness: 0.03, cornerRadius: 0.05, cornerHoles: true, holeDiameter: 0.045, holes: [{ x, z, diameter }] })`
- `new THREE.Electronics.EnclosureGeometry({ part: "base" | "lid" | "closed", scale: 15, width: 1.6, length: 1.1, height: 0.45, wallThickness: 0.04, cornerRadius: 0.08, flanges: false, cornerBosses: true, pcbStandoffs: true, ventSlots: 0, panelCutouts: [{ face: "front" | "back" | "left" | "right", x, y, width, height }], origin: "floor" | "center" })` (`panelCutouts` applies when `part !== "lid"`).
- `new THREE.Electronics.HeatsinkGeometry({ scale: 12, width: 0.5, length: 0.5, height: 0.24, baseThickness: 0.045, finCount: 11, finThickness: 0.018, taperRatio: 0.68, origin: "floor" | "center" })`
- `new THREE.Electronics.IcPackageGeometry({ preset: "DIP-8" | "DIP-16" | "SOIC-8" | "SOT-23" | "TQFP-32" | "LQFP-64" | "QFN-24" | "BGA-64" | "TO-220" | "D2PAK", scale: 30, kind, pinCount, bodyWidth, bodyLength, bodyHeight, pitch, origin: "board" | "center" })`
- `new THREE.Electronics.ConnectorGeometry({ kind: "usb-c" | "usb-a" | "rj45" | "barrel-jack" | "sma" | "hdmi" | "microsd" | "jst-xh" | "screw-terminal", scale: 20, poles: 4, pitch, origin: "board" | "center" })`
- `new THREE.Electronics.PinHeaderGeometry({ gender: "male" | "female" | "shrouded", scale: 20, rows: 2, cols: 8, pitch: 0.05, rightAngle: false })`
- `new THREE.Electronics.StandoffSpacerGeometry({ shape: "hex" | "round", thread: "M2" | "M2.5" | "M3" | "M4" | "M5", scale: 15, length: 0.16, acrossFlats, boreDiameter, maleStudLength: 0, origin: "floor" | "center" })`
- `new THREE.Electronics.DiscreteComponentGeometry({ kind: "smd-chip" | "electrolytic-cap" | "tactile-switch" | "led-domed" | "crystal-hc49", package: "0402" | "0603" | "0805" | "1206" | "2512", scale: 25, diameter, height, origin: "board" | "center" })`
- `new THREE.Electronics.DinRailGeometry({ profile: "ts35x7.5" | "ts35x15" | "ts15", scale: 10, length: 1.6, thickness, slotted: true })`""",
    ),
    KitCatalogSpec(
        kit_id="mechanical",
        namespace="THREE.Mechanical.{SpurGearGeometry, BevelGearGeometry, InternalRingGearGeometry, RackGeometry, PulleyGeometry, BearingGeometry, PillowBlockGeometry, BoltGeometry, NutGeometry, WasherGeometry, ShaftGeometry, ShaftCouplerGeometry, HelicalSpringGeometry, FlangePlateGeometry, ProfileExtrusionGeometry, gearMeshDistance}",
        short_summary="齿轮/带轮/轴承/螺栓螺母/阶梯轴/联轴器/弹簧/型材",
        cjk_keywords=(
            "机械",
            "齿轮",
            "齿条",
            "减速器",
            "变速箱",
            "传动",
            "轴承",
            "轴承座",
            "丝杠",
            "联轴器",
            "带轮",
            "皮带轮",
            "弹簧",
            "螺旋弹簧",
            "螺栓",
            "螺母",
            "垫片",
            "紧固件",
            "法兰",
            "主轴",
            "阶梯轴",
            "机械臂",
            "机器人",
            "发动机",
            "引擎",
            "涡轮",
            "铝型材",
            "型材",
            "机构",
            "泵轴",
        ),
        ascii_patterns=(
            r"\bTHREE\s*\.\s*Mechanical\b",
            r"\bgear(?:box)?\b",
            r"\bspur\s*gear\b",
            r"\bbevel\b",
            r"\brack\b",
            r"\bpulley\b",
            r"\bbearing\b",
            r"\bpillow\s*block\b",
            r"\bbolt\b",
            r"\bnut\b",
            r"\bwasher\b",
            r"\bfastener\b",
            r"\bshaft\b",
            r"\bcoupler\b",
            r"\bspring\b",
            r"\bflange\b",
            r"\bextrusion\b",
            r"\bt-?slot\b",
            r"\brobotic\b",
            r"\bturbine\b",
            r"\bengine\b",
            r"\bmechanical\b",
        ),
        guidance="""### Mechanical Kit (`THREE.Mechanical.*`)
- `new THREE.Mechanical.SpurGearGeometry({ module: 0.025, teeth: 20, pressureAngleDeg: 20, thickness: 0.08, helixAngleDeg: 0, bore: 0.1, keywayWidth: 0, keywayDepth: 0, hubRadius: 0, hubThickness: 0.08, lighteningHoles: 0, lighteningHoleRadius: 0 })` — gear disc lies in XZ plane with thickness along Y. Compute meshing center distance & tooth phase with `const meshInfo = THREE.Mechanical.gearMeshDistance(gear1Geom, gear2Geom)` -> `{ centerDistance, ratio, phaseOffsetRad }`.
- `new THREE.Mechanical.BevelGearGeometry({ module: 0.025, teeth: 20, mateTeeth: 20, coneAngleDeg: 45, faceWidth: 0.08, bore: 0.1, hubRadius: 0, hubLength: 0 })`, `InternalRingGearGeometry({ module, teeth: 42, outerRadius, thickness, boltCount, boltCircleRadius, boltHoleDiameter })`, `RackGeometry({ module, teeth: 12, thickness, backHeight })`.
- `new THREE.Mechanical.PulleyGeometry({ profile: "v-belt" | "timing" | "flat", pitchRadius: 0.25, width: 0.1, grooves: 2, teeth: 24, bore: 0.08, hubRadius: 0.12, hubWidth: 0.14 })`.
- `new THREE.Mechanical.BearingGeometry({ innerDiameter: 0.12, outerDiameter: 0.28, width: 0.07, shielded: false, flanged: false, balls: 10, radialSegments: 24 })` & `PillowBlockGeometry({ bore: 0.12, centerHeight: 0.22, baseLength: 0.72, baseWidth: 0.22, baseThickness: 0.08, housingRadius: 0.14, housingWidth: 0.18 })`.
- `new THREE.Mechanical.BoltGeometry({ preset: "M6" | "M8" | "M10" | "M12" | "M16", scale: 8, headType: "hex" | "socket" | "button" | "countersunk", length: 0.2, cosmeticThreads: true, origin: "bearing" | "center" })` — with `origin: "bearing"`, shank extends down to `-length`, so mount at `y >= length` or use `origin: "center"`. Pairs with `NutGeometry({ preset, scale, flanged, nyloc })` & `WasherGeometry({ preset, scale })`.
- `new THREE.Mechanical.ShaftGeometry({ diameter: 0.1, length: 0.8, chamfer: 0.008, bore: 0, dCut: 0, segments: [{ diameter, length, chamfer }] })` & `ShaftCouplerGeometry({ style: "jaw-spider" | "rigid-clamp", bore1: 0.1, bore2: 0.1, outerDiameter: 0.24, length: 0.32, jaws: 3 })`.
- `new THREE.Mechanical.HelicalSpringGeometry({ meanRadius: 0.12, wireRadius: 0.02, coils: 6, length: 0.45, flatEnds: true })`, `FlangePlateGeometry({ outerRadius: 0.25, thickness: 0.05, bore: 0.12, boltCount: 6, neckRadius: 0.16, neckHeight: 0.08 })`, `ProfileExtrusionGeometry({ profile: "t-slot" | "i-beam" | "c-channel" | "l-angle" | "rect-tube" | "round-tube" | "hex-bar", width: 0.12, height: 0.12, length: 1.2, wallThickness: 0.018 })`.""",
    ),
    KitCatalogSpec(
        kit_id="industrial",
        namespace="THREE.Industrial.{PipeRunGeometry, PipeFittingGeometry, ValveGeometry, CentrifugalPumpGeometry, PalletRackGeometry, ConveyorGeometry, CatwalkPlatformGeometry, IndustrialLadderGeometry, SafetyBarrierGeometry, StorageTankGeometry}",
        short_summary="管路管件/阀门/离心泵/货架/输送线/平台栈桥/爬梯/护栏/储罐",
        cjk_keywords=(
            "工业",
            "工厂",
            "车间",
            "产线",
            "流水线",
            "输送带",
            "传送带",
            "输送机",
            "货架",
            "仓储",
            "仓库",
            "立体库",
            "管道",
            "管路",
            "阀门",
            "离心泵",
            "水泵",
            "泵站",
            "储罐",
            "罐体",
            "反应釜",
            "平台",
            "栈桥",
            "走廊",
            "护栏",
            "防撞栏",
            "爬梯",
            "笼梯",
            "化工",
            "水处理",
            "制冷",
            "锅炉",
            "换热",
        ),
        ascii_patterns=(
            r"\bTHREE\s*\.\s*Industrial\b",
            r"\bpipe(?:line|run)?\b",
            r"\bvalve\b",
            r"\bpump\b",
            r"\bpallet\s*rack\b",
            r"\brack\b",
            r"\bconveyor\b",
            r"\bcatwalk\b",
            r"\bladder\b",
            r"\bbarrier\b",
            r"\bbollard\b",
            r"\btank\b",
            r"\bfactory\b",
            r"\bwarehouse\b",
            r"\bhvac\b",
            r"\bindustrial\b",
        ),
        guidance="""### Industrial Kit (`THREE.Industrial.*`)
- `new THREE.Industrial.PipeRunGeometry({ size: "DN50" | "DN80" | "DN100" | "DN150", outerDiameter, waypoints: [[0, 0.2, 0], [1.0, 0.2, 0], [1.0, 0.9, 0]], bendRadius: 0.18, flangedEnds: true, radialSegments: 16 })`
- `new THREE.Industrial.PipeFittingGeometry({ kind: "elbow-90" | "elbow-45" | "tee" | "cross" | "cap" | "reducer" | "eccentric-reducer", size: "DN80", secondarySize: "DN50", flanged: true })`
- `new THREE.Industrial.ValveGeometry({ kind: "gate-handwheel" | "ball-lever" | "butterfly" | "check" | "pneumatic-control", size: "DN80", openFraction: 0.5 })`
- `new THREE.Industrial.CentrifugalPumpGeometry({ suctionSize: "DN100", dischargeSize: "DN80", casingRadius: 0.26, motorPowerKw: 15, origin: "floor" | "center" })`
- `new THREE.Industrial.PalletRackGeometry({ bays: 2, levels: 3, bayWidth: 1.4, depth: 0.7, height: 2.2, uprightWidth: 0.07, beamHeight: 0.09, origin: "floor" | "center" })`
- `new THREE.Industrial.ConveyorGeometry({ kind: "roller" | "belt", length: 2.6, width: 0.6, height: 0.75, inclineDeg: 0, sideGuides: true, legCount: 3, origin: "floor" | "center" })`
- `new THREE.Industrial.CatwalkPlatformGeometry({ length: 2.6, width: 0.9, height: 1.4, guardrail: "both" | "front" | "none", railHeight: 0.9, origin: "floor" | "center" })`
- `new THREE.Industrial.IndustrialLadderGeometry({ height: 2.4, width: 0.44, rungSpacing: 0.28, includeCage: false, origin: "floor" | "center" })`
- `new THREE.Industrial.SafetyBarrierGeometry({ kind: "guardrail-double" | "guardrail-single" | "handrail" | "bollard", length: 2.0, height: 0.95, postSpacing: 1.0, origin: "floor" | "center" })`
- `new THREE.Industrial.StorageTankGeometry({ kind: "vertical-dished" | "horizontal-saddle" | "flat-api650" | "cone-hopper", radius: 0.55, shellHeight: 1.3, legHeight: 0.45, legCount: 4, manway: true, origin: "floor" | "center" })`""",
    ),
    KitCatalogSpec(
        kit_id="architecture",
        namespace="THREE.Architecture.{WallGeometry, SlabGeometry, StaircaseGeometry, RoofGeometry, DoorGeometry, WindowGeometry, RailingGeometry, ColumnGeometry, ArchwayGeometry}",
        short_summary="开洞墙体/楼板/楼梯/屋顶/门窗/栏杆/立柱/拱门",
        cjk_keywords=(
            "建筑",
            "房屋",
            "住宅",
            "别墅",
            "楼房",
            "展厅",
            "室内",
            "空间布局",
            "户型",
            "墙体",
            "墙面",
            "楼板",
            "地板",
            "楼梯",
            "旋转楼梯",
            "台阶",
            "屋顶",
            "屋面",
            "房门",
            "大门",
            "木门",
            "玻璃门",
            "推拉门",
            "门框",
            "门洞",
            "拱门",
            "门窗",
            "窗户",
            "幕墙",
            "栏杆",
            "扶手",
            "立柱",
            "柱子",
            "廊柱",
            "穹顶",
            "机房",
            "数据中心",
        ),
        ascii_patterns=(
            r"\bTHREE\s*\.\s*Architecture\b",
            r"\bwall\b",
            r"\bslab\b",
            r"\bstair(?:case)?\b",
            r"\broof\b",
            r"\bdoor\b",
            r"\bwindow\b",
            r"\brailing\b",
            r"\bcolumn\b",
            r"\barchway\b",
            r"\barchitecture\b",
            r"\bbuilding\b",
            r"\broom\b",
            r"\bfloorplan\b",
        ),
        guidance="""### Architecture Kit (`THREE.Architecture.*`)
- `new THREE.Architecture.WallGeometry({ length: 3.2, height: 1.8, thickness: 0.14, openings: [{ x: 0, y: 0.5, width: 0.8, height: 0.7, arch: false }], baseboardHeight: 0.08, corniceHeight: 0.06, origin: "floor" | "center" })` (set `y: 0` in opening for doorway).
- `new THREE.Architecture.SlabGeometry({ width: 3.4, depth: 2.8, thickness: 0.14, openings: [{ shape: "rect" | "circle", x: 0.6, z: 0.4, width: 0.9, depth: 1.1 }], origin: "top" | "bottom" | "center" })`
- `new THREE.Architecture.StaircaseGeometry({ mode: "straight" | "l-shape" | "u-shape" | "spiral", turn: "right" | "left", rise: 1.8, width: 0.75, solid: true, turns: 0.75, innerRadius: 0.15, origin: "floor" | "center" })`
- `new THREE.Architecture.RoofGeometry({ style: "gable" | "hip" | "shed" | "gambrel" | "mansard" | "flat-parapet", width: 3.2, depth: 2.8, overhang: 0.2, pitchDeg: 28, thickness: 0.12, solid: true, origin: "eave" | "center" })`
- `new THREE.Architecture.DoorGeometry({ style: "panel-4" | "panel-1" | "half-lite" | "french" | "louvered" | "vision-lite" | "arched" | "flush", operation: "swing" | "slider" | "barn" | "pocket" | "bifold", width: 0.8, height: 1.6, openAngleDeg: 30, includeFrame: true, handle: "lever" | "knob" | "pull" | "push-bar" | "none", origin: "floor" | "center" })`
- `new THREE.Architecture.WindowGeometry({ style: "mullion-grid" | "arched" | "single-hung" | "double-hung" | "slider" | "casement" | "awning" | "hopper", width: 1.0, height: 0.9, mullionsX: 2, mullionsY: 2, openFraction: 0, sill: true, casing: true, origin: "sill" | "center" })`
- `new THREE.Architecture.RailingGeometry({ style: "baluster" | "panel" | "horizontal-bar", length: 2.4, height: 0.85, postSpacing: 1.2, origin: "floor" | "center" })`, `ColumnGeometry({ style: "doric" | "tuscan" | "fluted" | "h-column" | "square-pilaster", height: 2.0, radius: 0.16, entasis: 0.86, origin: "floor" | "center" })`, `ArchwayGeometry({ profile: "semicircular" | "segmental" | "pointed", span: 1.2, height: 1.8, pierWidth: 0.3, depth: 0.25, keystone: true, origin: "floor" | "center" })`.""",
    ),
    KitCatalogSpec(
        kit_id="science",
        namespace="THREE.Science.{MoleculeGeometry, CrystalLatticeGeometry, AtomicOrbitalGeometry, OpticalElementGeometry, SurfacePlotGeometry, ParametricSurfaceGeometry, VectorFieldGeometry, Axes3DGeometry, DoubleHelixGeometry, RibbonGeometry, IsoSurfaceGeometry, StreamlineGeometry, DashedLineGeometry, AngleArcGeometry}",
        short_summary="分子/晶格/轨道/光学透镜棱镜/双螺旋/函数曲面/流线/矢量场",
        cjk_keywords=(
            "科学",
            "科研",
            "物理",
            "化学",
            "生物",
            "分子",
            "原子",
            "化学键",
            "晶体",
            "晶格",
            "晶胞",
            "钙钛矿",
            "石墨烯",
            "双螺旋",
            "基因",
            "蛋白",
            "轨道",
            "电子云",
            "光学",
            "透镜",
            "棱镜",
            "光路",
            "折射",
            "激光",
            "曲面",
            "函数",
            "等值面",
            "流线",
            "流场",
            "矢量场",
            "向量场",
            "磁场",
            "电场",
            "坐标系",
            "量子",
            "实验",
        ),
        ascii_patterns=(
            r"\bTHREE\s*\.\s*Science\b",
            r"\bmolecule\b",
            r"\batom(?:ic)?\b",
            r"\bcrystal\b",
            r"\blattice\b",
            r"\bperovskite\b",
            r"\bgraphene\b",
            r"\bdna\b",
            r"\bprotein\b",
            r"\bribbon\b",
            r"\borbital\b",
            r"\boptic(?:al|s)?\b",
            r"\blens\b",
            r"\bprism\b",
            r"\bsurface\s*plot\b",
            r"\bisosurface\b",
            r"\bstreamline\b",
            r"\bvector\s*field\b",
            r"\baxes3d\b",
            r"\bscience\b",
            r"\bphysics\b",
            r"\bchemistry\b",
        ),
        guidance="""### Science Kit (`THREE.Science.*`)
- **Vertex Color Tip**: Most Science geometries bake vertex colors (`color` attribute). Use `new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 })` without dark tint so CPK / colormap colors stay bright.
- `new THREE.Science.MoleculeGeometry({ preset: "benzene" | "water" | "ammonia" | "co2" | "ethene" | "ethanol" | "cyclohexane" | "caffeine" | "methane", style: "ball-and-stick" | "space-filling" | "licorice", scale: 0.25, atoms: [{ element, position: [x,y,z] }], bonds: [[i, j, order]] })`
- `new THREE.Science.CrystalLatticeGeometry({ lattice: "fcc" | "sc" | "bcc" | "diamond" | "hcp" | "nacl" | "perovskite" | "graphene", cells: [2, 2, 2], latticeConstant: 0.48, includeBonds: true, showUnitCell: true, millerPlanes: [{ hkl: [1, 1, 1], color: 0x38bdf8 }], origin: "center" })`
- `new THREE.Science.OpticalElementGeometry({ kind: "biconvex" | "planoconvex" | "biconcave" | "planoconcave" | "meniscus" | "prism-equilateral" | "prism-right-angle", diameter: 0.6, curvatureRadius1: 0.55, curvatureRadius2: 0.55, thickness: 0.14, length: 0.6 })`
- `new THREE.Science.DoubleHelixGeometry({ turns: 2, basePairsPerTurn: 10.5, radius: 0.35, pitch: 1.1, origin: "floor" | "center" })`, `AtomicOrbitalGeometry({ orbital: "2pz" | "1s" | "2px" | "2py" | "3dz2" | "3dxz" | "3dxy", scale: 0.8 })`
- `new THREE.Science.SurfacePlotGeometry({ preset: "sinc" | "saddle" | "gaussian" | "ripple" | "monkey-saddle", fn, width: 2.2, depth: 2.2, heightScale: 0.55, segmentsX: 40, segmentsZ: 40, solid: true, colormap: "viridis" | "plasma" | "turbo" | "coolwarm" })`
- `new THREE.Science.ParametricSurfaceGeometry({ kind: "torus-knot" | "spherical-harmonic" | "dupin-cyclide" | "twisted-torus", radius: 0.7, tubeRadius: 0.16 })`, `IsoSurfaceGeometry({ preset: "gyroid" | "schwarz-p" | "schwarz-d" | "pi-orbital" | "sp3-hybrid" | "dipole-potential", resolution: 18, scale: 1.0, colormap: "coolwarm" })`
- `new THREE.Science.VectorFieldGeometry({ preset: "dipole" | "vortex" | "saddle" | "radial" | "helical", grid: 5, span: 2.0 })`, `StreamlineGeometry({ preset: "dipole" | "lorenz" | "rossler" | "vortex" | "helmholtz", seedCount: 8, colormap: "viridis" })`
- `new THREE.Science.Axes3DGeometry({ length: 1.4, ticks: 4, symmetric: false })`, `DashedLineGeometry({ points: [[x,y,z], ...], dashLength: 0.08, gapLength: 0.05, radius: 0.014, color: 0x0071e3 })`, `AngleArcGeometry({ vertex: [0,0,0], armA: [1,0,0], armB: [0,1,0], radius: 0.35, arrowEnds: true, color: 0xf59e0b })`.""",
    ),
    KitCatalogSpec(
        kit_id="procedural",
        namespace="THREE.{ProceduralTexture, CanvasTexture, ImprovedNoise, SimplexNoise, GridHelper, AxesHelper, ArrowHelper, Box3, SplineCurve}",
        short_summary="程序化 PBR 纹理/像素画布贴图/噪声/辅助网格与坐标轴",
        cjk_keywords=(
            "纹理",
            "贴图",
            "拉丝",
            "金属拉丝",
            "碳纤维",
            "木纹",
            "大理石",
            "混凝土",
            "砖墙",
            "织物",
            "皮革",
            "锈蚀",
            "棋盘格",
            "网格",
            "坐标轴",
            "噪声",
            "地形",
            "看板",
            "铭牌",
            "屏幕",
            "程序化",
        ),
        ascii_patterns=(
            r"\bTHREE\s*\.\s*(?:ProceduralTexture|CanvasTexture|ImprovedNoise|SimplexNoise|GridHelper|AxesHelper|ArrowHelper|Box3Helper|BoxHelper|SplineCurve)\b",
            r"\bprocedural\b",
            r"\btexture\b",
            r"\bbrushed\s*metal\b",
            r"\bcarbon\s*fiber\b",
            r"\bmarble\b",
            r"\bconcrete\b",
            r"\bwood\b",
            r"\bnoise\b",
            r"\bgrid\s*helper\b",
            r"\baxes\s*helper\b",
            r"\bcanvas\s*texture\b",
        ),
        guidance="""### Procedural Textures & Helpers (`THREE.*` directly)
- `THREE.ProceduralTexture`: presets `"checkerboard"`, `"grid"`, `"wood"`, `"marble"`, `"brushedMetal"`, `"carbonFiber"`, `"concrete"`, `"brick"`, `"fabric"`, `"leather"`, `"rust"`.
  - Usage: `const metalTex = THREE.ProceduralTexture.brushedMetal({ size: 256, scale: 2, seed: 1, color: 0xe2e8f0, color2: 0xcbd5e1, roughness: 0.35, normalStrength: 1 });`
  - Returns `{ map, normalMap, roughnessMap, metalnessMap }` — spread directly into material: `new THREE.MeshStandardMaterial({ ...metalTex, roughness: 0.4, metalness: 0.28 })` (keep material `color` default white so `map` is not double-tinted; respect the <= 16 textures budget).
- `new THREE.CanvasTexture({ data: rgbaUint8ClampedArray, width, height })` — **SANDBOX SAFE**: NEVER reference `document` (blocked by security policy); pass an RGBA `Uint8ClampedArray` pixel buffer `{ data, width, height }`.
- `new THREE.ImprovedNoise()` (`.noise(x, y, z)`) & `new THREE.SimplexNoise(seed)` (`.noise(x, y)`, `.noise3d(x, y, z)`).
- `new THREE.GridHelper(size, divisions, colorCenterLine, colorGrid)`, `new THREE.AxesHelper(size)`, `new THREE.ArrowHelper(dirVec3, originVec3, length, hex)`, `new THREE.Box3(min, max)`.""",
    ),
)


def _matches_spec(spec: KitCatalogSpec, combined_text: str, lowered_text: str) -> bool:
    if spec.kit_id == "cad":
        return True
    if any(keyword in combined_text for keyword in spec.cjk_keywords):
        return True
    return any(re.search(pattern, lowered_text, re.IGNORECASE) for pattern in spec.ascii_patterns)


def build_ondemand_kits_guidance(user_text: str, existing_code: str = "") -> tuple[list[str], str]:
    """Select relevant Three-Live engineering kits and format prompt guidance.

    Always includes `"cad"` and dynamically selects matching domain kits based on
    Chinese and English keywords in `user_text` and `existing_code`. Also appends
    a compact 1-line index of remaining `THREE.*` namespaces so the model can
    combine any kit freely on demand.
    """

    combined_text = f"{user_text or ''}\n{existing_code or ''}"
    lowered_text = combined_text.lower()

    selected_specs: list[KitCatalogSpec] = []
    remaining_specs: list[KitCatalogSpec] = []

    for spec in _KIT_SPECS:
        if _matches_spec(spec, combined_text, lowered_text):
            selected_specs.append(spec)
        else:
            remaining_specs.append(spec)

    selected_ids = [spec.kit_id for spec in selected_specs]

    sections = [
        "## THREE-LIVE ENGINEERING KITS & FREEFORM CREATIVE CRAFT (ON-DEMAND)",
        (
            "**Reference + Freeform Creative Craft**: Treat the engineering kits below as "
            "high-precision mechanical/electronic/architectural/scientific building blocks, AND "
            "freely combine them with custom chamfered/hollowed `ExtrudeGeometry`, `LatheGeometry`, "
            "`TubeGeometry` ribbon cables/harnesses, `PatternInstancer` fastener/fin arrays, copper "
            "standoffs, mounting brackets, and layered sub-assemblies instead of plain flat "
            "`BoxGeometry` slabs. Keep total scene composition compact (`2.2–3.6m` radius), stay "
            "under 1,000 meshes / 100k vertices / 16 textures, and preserve bright Apple Light Studio contrast."
        ),
        *(spec.guidance for spec in selected_specs),
    ]

    if remaining_specs:
        index_items = "; ".join(
            f"`{spec.namespace}` ({spec.short_summary})"
            for spec in remaining_specs
        )
        sections.append(f"**Other Available `THREE.*` Kits (On-Demand)**: {index_items}")

    return selected_ids, "\n\n".join(sections)
