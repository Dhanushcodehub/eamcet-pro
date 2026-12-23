import { useState } from "react";
import { Atom, FlaskConical, Compass, BookOpen, Layers, Sparkles, CheckCircle2 } from "lucide-react";
import { MascotSticker, DoodleRoadmap } from "../components/MascotSticker.jsx";

const C = {
  card: "#191919",
  cardSoft: "#141414",
  border: "#272727",
  lime: "#c8f751",
  text: "#f4f4f4",
  muted: "#8c8c8c",
  faint: "#5f5f5f",
};

const SYLLABUS = {
  Physics: {
    color: "#c8f751",
    tint: "rgba(200,247,81,0.12)",
    icon: <Atom size={16} />,
    units: [
      { name: "Physical World and Measurement", topics: ["Units and dimensions", "Dimensional analysis", "Significant figures"] },
      { name: "Kinematics", topics: ["Motion in straight line", "Projectile motion", "Circular motion", "Relative velocity"] },
      { name: "Laws of Motion", topics: ["Newton's laws", "Friction", "Circular dynamics", "Work–Energy theorem"] },
      { name: "Work, Energy and Power", topics: ["Work by constant/variable force", "Kinetic & potential energy", "Conservation of energy", "Collisions"] },
      { name: "Rotational Motion", topics: ["Torque & angular momentum", "Moment of inertia", "Rolling motion"] },
      { name: "Gravitation", topics: ["Kepler's laws", "Universal gravitation", "Escape velocity", "Satellites"] },
      { name: "Properties of Matter", topics: ["Elasticity", "Viscosity", "Surface tension", "Fluid statics & dynamics"] },
      { name: "Thermodynamics", topics: ["Laws of thermodynamics", "Carnot engine", "Heat transfer", "Specific heat"] },
      { name: "Waves & Oscillations", topics: ["SHM", "Wave motion", "Sound waves", "Doppler effect"] },
      { name: "Electrostatics", topics: ["Coulomb's law", "Electric field", "Potential", "Capacitors"] },
      { name: "Current Electricity", topics: ["Ohm's law", "Kirchhoff's laws", "Wheatstone bridge", "RC circuits"] },
      { name: "Magnetism", topics: ["Biot-Savart law", "Ampere's law", "Magnetic force", "EMF & induction"] },
      { name: "Optics", topics: ["Reflection", "Refraction", "Lenses", "Wave optics", "Diffraction"] },
      { name: "Modern Physics", topics: ["Photoelectric effect", "Bohr model", "Radioactivity", "Nuclear reactions"] },
      { name: "Semiconductors", topics: ["p-n junction", "Transistors", "Logic gates", "Communication systems"] },
    ],
  },
  Chemistry: {
    color: "#7dd3fc",
    tint: "rgba(125,211,252,0.12)",
    icon: <FlaskConical size={16} />,
    units: [
      { name: "Basic Concepts", topics: ["Mole concept", "Atomic mass", "Stoichiometry", "Limiting reagent"] },
      { name: "Atomic Structure", topics: ["Quantum numbers", "Orbitals", "Electronic configuration", "Periodic trends"] },
      { name: "Chemical Bonding", topics: ["Ionic, covalent & metallic bonds", "VSEPR", "Hybridisation", "Molecular orbital theory"] },
      { name: "States of Matter", topics: ["Ideal gas law", "Real gases", "Liquids & solids", "Colligative properties"] },
      { name: "Thermochemistry", topics: ["Enthalpy", "Hess's law", "Bond energies", "Gibb's free energy"] },
      { name: "Equilibrium", topics: ["Law of mass action", "Kp & Kc", "Le-Chatelier's principle", "Ionic equilibrium"] },
      { name: "Redox & Electrochemistry", topics: ["Oxidation states", "Galvanic cells", "Nernst equation", "Electrolysis"] },
      { name: "Chemical Kinetics", topics: ["Rate laws", "Order of reaction", "Arrhenius equation", "Catalysis"] },
      { name: "Coordination Chemistry", topics: ["IUPAC nomenclature", "Isomerism", "Crystal field theory", "Stability constants"] },
      { name: "Organic: Basics", topics: ["IUPAC naming", "Isomerism", "Inductive & mesomeric effects", "Reaction intermediates"] },
      { name: "Organic: Reactions", topics: ["Halogenation", "Alcohols/Ethers", "Aldehydes/Ketones", "Carboxylic acids"] },
      { name: "Aromatic Chemistry", topics: ["Benzene structure", "EAS", "Phenols", "Diazonium salts"] },
      { name: "Biomolecules & Polymers", topics: ["Carbohydrates", "Proteins", "Nucleic acids", "Synthetic polymers"] },
      { name: "s & p-Block Elements", topics: ["Alkali metals", "Halogens", "Noble gases", "Oxoacids"] },
      { name: "d & f-Block, Metallurgy", topics: ["Transition metals", "Lanthanides", "Extraction of metals"] },
    ],
  },
  Mathematics: {
    color: "#fbbf77",
    tint: "rgba(251,191,119,0.12)",
    icon: <Compass size={16} />,
    units: [
      { name: "Sets, Relations & Functions", topics: ["Types of sets", "Functions & inverse", "Composition", "Real-valued functions"] },
      { name: "Algebra: Complex Numbers", topics: ["Argand plane", "Modulus & argument", "De Moivre's theorem"] },
      { name: "Algebra: Matrices", topics: ["Types of matrices", "Determinants", "Inverse", "Linear equations (Cramer)"] },
      { name: "Quadratic Equations", topics: ["Nature of roots", "Sum/product of roots", "Inequalities"] },
      { name: "Progressions & Series", topics: ["AP, GP, HP", "Sum of series", "Binomial theorem"] },
      { name: "Permutations & Combinations", topics: ["Fundamental principle", "nPr, nCr", "Circular arrangements"] },
      { name: "Probability", topics: ["Classical definition", "Conditional probability", "Bayes' theorem", "Distributions"] },
      { name: "Trigonometry", topics: ["Ratios & identities", "Multiple angles", "Inverse trig", "Heights & distances"] },
      { name: "Coordinate: Straight Lines", topics: ["Forms of lines", "Angle bisectors", "Distance formula"] },
      { name: "Coordinate: Circles, Conics", topics: ["Circle equation", "Tangents", "Parabola", "Ellipse", "Hyperbola"] },
      { name: "3D Geometry", topics: ["Direction cosines", "Line in 3D", "Plane equations", "Distance"] },
      { name: "Vectors", topics: ["Dot & cross product", "Scalar triple product", "Applications"] },
      { name: "Differential Calculus", topics: ["Limits & continuity", "Differentiation", "Rolle's & MVT", "Maxima/Minima"] },
      { name: "Integral Calculus", topics: ["Indefinite integrals", "Definite integrals", "Area under curves"] },
      { name: "Differential Equations", topics: ["Order & degree", "Variable separable", "Linear DE", "Exact DE"] },
    ],
  },
};

function SyllabusPage() {
  const [active, setActive] = useState("Physics");
  const subjects = Object.keys(SYLLABUS);
  const { color, tint, icon, units } = SYLLABUS[active];
  const topicCount = units.reduce((a, u) => a + u.topics.length, 0);

  return (
    <div style={{ color: C.text, fontFamily: "'Plus Jakarta Sans',sans-serif" }}>
      <style>{`
        @keyframes sylFadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        .syl-fade { animation: sylFadeUp 0.32s ease both; }
        .syl-tabs::-webkit-scrollbar { display: none; }
        .syl-tabs { -ms-overflow-style: none; scrollbar-width: none; }
        .syl-subject-tab {
          padding: 9px 17px; border-radius: 30px; cursor: pointer; flex-shrink: 0;
          font-family: 'Plus Jakarta Sans',sans-serif; font-size: 13px; font-weight: 700;
          display: flex; align-items: center; gap: 7px; transition: all 0.18s;
          background: ${C.cardSoft}; border: 1px solid ${C.border}; color: ${C.muted};
        }
        .syl-subject-tab:hover { border-color: #3d3d3d; color: ${C.text}; }
        .syl-subject-tab.active { background: ${C.lime}; border-color: ${C.lime}; color: #0b0b0b; }
        .syl-unit {
          background: ${C.card}; border: 1px solid ${C.border}; border-radius: 16px; padding: 16px;
          transition: border-color 0.18s, transform 0.18s; position: relative; overflow: hidden;
        }
        .syl-unit:hover { border-color: #3d3d3d; transform: translateY(-2px); }
        .syl-topic {
          display: inline-block; background: #232323; border: 1px solid #2e2e2e;
          border-radius: 20px; padding: 3px 10px; font-size: 11px; color: #cfcfcf; margin: 3px 3px 0 0;
        }
        @media (max-width: 900px) { .syl-grid { grid-template-columns: 1fr 1fr !important; gap: 10px !important; } }
        @media (max-width: 640px) { .syl-grid { grid-template-columns: 1fr !important; } .syl-unit { padding: 14px; } }
      `}</style>

      {/* Header */}
      <div className="syl-fade" style={{ marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <DoodleRoadmap size={52} />
          <div>
            <h1 style={{ margin: 0, fontSize: 23, fontWeight: 800, color: C.text, letterSpacing: -0.7 }}>Syllabus &amp; Courses</h1>
            <p style={{ margin: "4px 0 0", color: C.muted, fontSize: 12.5 }}>Complete TG EAPCET chapter-by-chapter breakdown</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <MascotSticker name="syllabus" size={84} alt="Eamy holding exam syllabus roadmap and compass" />
          <div style={{ display: "flex", alignItems: "center", gap: 7, background: tint, border: `1px solid ${color}44`, borderRadius: 99, padding: "6px 12px" }}>
            <Sparkles size={12} color={color} />
            <span style={{ fontSize: 11, color, fontWeight: 700 }}>{topicCount} topics mapped</span>
          </div>
        </div>
      </div>

      {/* Subject tabs */}
      <div className="syl-tabs syl-fade" style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto", paddingBottom: 4 }}>
        {subjects.map(s => {
          const isActive = s === active;
          return (
            <button key={s} onClick={() => setActive(s)} className={`syl-subject-tab ${isActive ? "active" : ""}`}>
              <span style={{ color: isActive ? "#0b0b0b" : SYLLABUS[s].color }}>{SYLLABUS[s].icon}</span>
              {s}
            </button>
          );
        })}
      </div>

      {/* Stats bar */}
      <div className="syl-fade" style={{
        display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
        background: C.cardSoft, border: `1px solid ${C.border}`, borderRadius: 14,
        padding: "12px 16px", marginBottom: 16,
      }}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: tint, color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          {icon}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <span style={{ color: C.text, fontSize: 13.5, fontWeight: 700 }}>{active}</span>
          <span style={{ color: C.faint, fontSize: 11.5 }}>{units.length} units · {topicCount} topics</span>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, color: C.faint, fontSize: 10.5 }}>
          <Layers size={12} /> 15 units per subject
        </div>
      </div>

      {/* Units */}
      <div className="syl-grid syl-fade" style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12 }}>
        {units.map((unit, i) => (
          <div key={i} className="syl-unit" style={{ animationDelay: `${i * 0.03}s` }}>
            <div style={{ position: "absolute", top: -30, right: -30, width: 90, height: 90, borderRadius: "50%", background: `${color}08`, pointerEvents: "none" }} />
            <div style={{ display: "flex", alignItems: "flex-start", gap: 9, marginBottom: 10, position: "relative" }}>
              <div style={{
                width: 26, height: 26, borderRadius: 8, background: tint, border: `1px solid ${color}33`,
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 10, fontWeight: 700, color }}>{String(i + 1).padStart(2, "0")}</span>
              </div>
              <span style={{ color: C.text, fontSize: 13, fontWeight: 600, lineHeight: 1.35 }}>{unit.name}</span>
              <CheckCircle2 size={13} color="#2f2f2f" style={{ marginLeft: "auto", flexShrink: 0 }} />
            </div>
            <div>
              {unit.topics.map((t, j) => (
                <span key={j} className="syl-topic">{t}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default SyllabusPage;
