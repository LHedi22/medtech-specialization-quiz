import { Document, Font, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Program } from "@quiz/engine";
import type { Line, ReportView } from "../render";
import { LOGO, MONTSERRAT } from "./assets.generated";

Font.register({
  family: "Montserrat",
  fonts: MONTSERRAT.map((f) => ({ src: f.src, fontWeight: f.weight })),
});
// Keep words whole: the default hyphenation splits French words badly.
Font.registerHyphenationCallback((word) => [word]);

/** Brand tokens, copied from apps/web/src/app/globals.css (the PDF cannot read CSS variables). */
const C = {
  teal: "#057999",
  teal50: "#e9f4f7",
  navy: "#203549",
  orange: "#f39313",
  yellow: "#ffd200",
  green: "#006450",
  ink: "#212529",
  muted: "#5b6b7a",
  line: "#dfe5ea",
  mist: "#f6f6f6",
};
const PROGRAM: Record<Program, string> = { SE: C.teal, CSE: C.orange, RE: C.green };

/** Text the app supplies from its message files, so the PDF and the page use the same words. */
export type PdfLabels = {
  eyebrow: string;
  title: string;
  legend: string;
  legendResearch: string;
  legendAdvice: string;
  sections: Record<
    "fit" | "interests" | "personality" | "values" | "why" | "evidence" | "paths" | "vision",
    string
  >;
  versions: string;
  page: string; // "Page {page} of {total}" with the two slots left in
};

const s = StyleSheet.create({
  page: {
    fontFamily: "Montserrat",
    fontSize: 9.5,
    lineHeight: 1.5,
    color: C.ink,
    paddingTop: 36,
    paddingBottom: 54,
    paddingHorizontal: 44,
  },
  topBar: { position: "absolute", top: 0, left: 0, right: 0, height: 5, backgroundColor: C.navy },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  logo: { width: 92, height: 37 },
  eyebrowRow: { flexDirection: "row", alignItems: "center", marginTop: 22 },
  eyebrowRule: { width: 2, height: 11, backgroundColor: C.teal, marginRight: 7 },
  eyebrow: { fontSize: 8, fontWeight: 600, letterSpacing: 1.6, color: C.teal },
  title: {
    fontSize: 24,
    fontWeight: 700,
    color: C.navy,
    marginTop: 6,
    marginBottom: 4,
    lineHeight: 1.2,
    letterSpacing: -0.4,
  },
  lead: { fontSize: 12, marginTop: 6, lineHeight: 1.4, color: C.ink },
  card: { borderWidth: 1, borderColor: C.line, borderRadius: 3, padding: 14, marginTop: 14 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  badge: {
    fontSize: 7.5,
    fontWeight: 700,
    color: "#ffffff",
    paddingVertical: 2,
    paddingHorizontal: 5,
    borderRadius: 2,
    marginRight: 8,
  },
  bar: { height: 5, backgroundColor: C.mist, borderRadius: 3, marginTop: 4, marginBottom: 9 },
  small: { fontSize: 8, color: C.muted },
  section: { marginTop: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line },
  h2: { fontSize: 14, fontWeight: 700, color: C.navy, marginTop: 4 },
  intro: { color: C.muted, marginTop: 3, marginBottom: 8 },
  h3: { fontSize: 10.5, fontWeight: 600, color: C.navy },
  marker: { fontSize: 6, fontWeight: 700, letterSpacing: 0.8, color: C.navy },
  chip: {
    fontSize: 8.5,
    fontWeight: 600,
    color: C.navy,
    backgroundColor: C.mist,
    paddingVertical: 4,
    paddingHorizontal: 7,
    borderRadius: 2,
    marginRight: 5,
    marginBottom: 5,
  },
  bullet: { flexDirection: "row", marginTop: 2 },
  dot: { width: 3.5, height: 3.5, borderRadius: 2, marginTop: 5, marginRight: 6 },
  next: { marginTop: 20, backgroundColor: C.green, padding: 16, borderRadius: 3 },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 44,
    right: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: C.muted,
  },
});

function Marked({ line, markers }: { line: Line; markers: ReportView["markers"] }) {
  return (
    <Text>
      {line.text}
      {line.marker && (
        <Text
          style={[s.marker, { backgroundColor: line.marker === "research" ? C.teal50 : "#fdefdc" }]}
        >
          {"  "}
          {markers[line.marker].toUpperCase()}{" "}
        </Text>
      )}
    </Text>
  );
}

function Eyebrow({ children }: { children: string }) {
  return (
    <View style={s.eyebrowRow}>
      <View style={s.eyebrowRule} />
      <Text style={s.eyebrow}>{children.toUpperCase()}</Text>
    </View>
  );
}

function Section({
  n,
  title,
  intro,
  children,
  breakBefore,
}: {
  n: number;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  breakBefore?: boolean;
}) {
  return (
    <View style={s.section} break={breakBefore}>
      <View wrap={false}>
        <Text style={s.eyebrow}>{String(n).padStart(2, "0")}</Text>
        <Text style={s.h2}>{title}</Text>
        {intro ? <Text style={s.intro}>{intro}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function Badge({ program }: { program: Program }) {
  // White on orange fails contrast: the brand puts navy text on orange (as the web badge does).
  const color = program === "CSE" ? C.navy : "#ffffff";
  return <Text style={[s.badge, { backgroundColor: PROGRAM[program], color }]}>{program}</Text>;
}

function Bar({ value, color }: { value: number; color: string }) {
  return (
    <View style={s.bar}>
      <View
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          height: 5,
          borderRadius: 3,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

function Bullets({ items, color }: { items: string[]; color: string }) {
  return (
    <View>
      {items.map((item) => (
        <View key={item} style={s.bullet}>
          <View style={[s.dot, { backgroundColor: color }]} />
          <Text style={{ flex: 1 }}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** The student report as a printable A4 document. Same content and order as the /report page. */
export function ReportDocument({ r, labels }: { r: ReportView; labels: PdfLabels }) {
  const m = r.markers;
  return (
    <Document title={labels.title} author="MedTech" language={r.locale} creator="MedTech">
      <Page size="A4" style={s.page}>
        <View style={s.topBar} fixed />
        <View style={s.head}>
          <Image src={LOGO} style={s.logo} />
          <Text style={s.small}>{r.locale.toUpperCase()}</Text>
        </View>

        {/* 1. Fit at a glance */}
        <Eyebrow>{labels.eyebrow}</Eyebrow>
        <Text style={s.title}>{labels.title}</Text>
        {r.fit.lead.map((line, i) => (
          <Text key={i} style={s.lead}>
            <Marked line={line} markers={m} />
          </Text>
        ))}
        <View style={s.card} wrap={false}>
          <View style={[s.row, { marginBottom: 10 }]}>
            <Text style={[s.eyebrow, { color: C.muted }]}>{labels.sections.fit.toUpperCase()}</Text>
            <Text style={s.small}>
              {r.fit.interest.label}
              {r.colon}
              <Text style={{ fontWeight: 700, color: C.navy }}>{r.fit.interest.text}</Text>
            </Text>
          </View>
          {r.fit.programs.map((p) => (
            <View key={p.program}>
              <View style={s.row}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Badge program={p.program} />
                  <Text style={s.h3}>{p.name}</Text>
                  <Text style={[s.small, { marginLeft: 6 }]}>{p.labelText}</Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: 700, color: C.navy }}>
                  {p.share}
                  {r.percent}
                </Text>
              </View>
              <Bar value={p.share} color={PROGRAM[p.program]} />
            </View>
          ))}
          <Text style={s.small}>{r.fit.note}</Text>
        </View>
        <Text style={[s.small, { marginTop: 8 }]}>
          {labels.legend} {m.research.toUpperCase()} {labels.legendResearch}{" "}
          {m.advice.toUpperCase()} {labels.legendAdvice}
        </Text>

        {/* 2. Interests */}
        <Section
          n={2}
          title={labels.sections.interests}
          intro={<Marked line={r.interests.intro} markers={m} />}
        >
          <Text
            style={{
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 4,
              lineHeight: 1.2,
              color: C.teal,
              marginBottom: 6,
            }}
          >
            {r.interests.code.split("").join("·")}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 6 }}>
            {r.interests.types.map((type) => (
              <View key={type.key} style={{ width: "50%", paddingRight: 14 }} wrap={false}>
                <View style={s.row}>
                  <Text style={type.inCode ? s.h3 : { color: C.muted }}>
                    {type.key} · {type.name}
                  </Text>
                  <Text style={s.small}>{type.score}</Text>
                </View>
                <Bar value={type.score} color={type.inCode ? C.teal : C.line} />
              </View>
            ))}
          </View>
          {r.interests.types
            .filter((type) => type.inCode)
            .map((type) => (
              <Text key={type.key} style={{ marginTop: 4 }}>
                <Text style={{ fontWeight: 600, color: C.navy }}>{type.name}. </Text>
                <Marked line={type.text} markers={m} />
              </Text>
            ))}
        </Section>

        {/* 3. Personality */}
        <Section
          n={3}
          title={labels.sections.personality}
          intro={<Marked line={r.personality.intro} markers={m} />}
        >
          {r.personality.traits.map((trait) => (
            <View
              key={trait.key}
              wrap={false}
              style={{
                borderWidth: 1,
                borderColor: C.line,
                borderRadius: 3,
                padding: 10,
                marginBottom: 6,
              }}
            >
              <View style={s.row}>
                <Text style={s.h3}>{trait.name}</Text>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  {[0, 1, 2].map((i) => (
                    <View
                      key={i}
                      style={{
                        width: 12,
                        height: 4,
                        borderRadius: 2,
                        marginLeft: 3,
                        backgroundColor:
                          i <= ({ low: 0, mid: 1, high: 2 } as const)[trait.level]
                            ? C.navy
                            : C.line,
                      }}
                    />
                  ))}
                  <Text style={[s.small, { marginLeft: 6 }]}>{trait.levelText}</Text>
                </View>
              </View>
              {trait.lines.map((line, i) => (
                <Text key={i} style={{ marginTop: 3 }}>
                  <Marked line={line} markers={m} />
                </Text>
              ))}
            </View>
          ))}
          <Text style={s.small}>{r.personality.provisional}</Text>
        </Section>

        {/* 4. Values */}
        <Section n={4} title={labels.sections.values} intro={r.values.intro}>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }} wrap={false}>
            {r.values.picked.map((v) => (
              <Text key={v} style={s.chip}>
                {v}
              </Text>
            ))}
          </View>
          {r.values.links.map((line, i) => (
            <Text key={i} style={{ marginTop: 3 }}>
              <Marked line={line} markers={m} />
            </Text>
          ))}
        </Section>

        {/* 5. Why these scores */}
        <Section n={5} title={labels.sections.why} intro={r.why.intro}>
          <View style={{ flexDirection: "row" }} wrap={false}>
            {r.why.programs.map((p) => (
              <View key={p.program} style={{ width: "33.3%", paddingRight: 10 }}>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                  <Badge program={p.program} />
                  <Text style={[s.h3, { fontSize: 9, flex: 1 }]}>{p.name}</Text>
                </View>
                <Bullets items={p.reasons} color={C.orange} />
              </View>
            ))}
          </View>
        </Section>

        {/* 6. Hands-on evidence */}
        <Section n={6} title={labels.sections.evidence} intro={r.evidence.intro}>
          {r.evidence.lines.map((line, i) => (
            <Text key={i}>
              <Marked line={line} markers={m} />
            </Text>
          ))}
        </Section>

        {/* 7. Three paths */}
        <Section n={7} title={labels.sections.paths} intro={r.paths.intro}>
          {r.paths.programs.map((p) => (
            <View
              key={p.program}
              wrap={false}
              style={{
                borderWidth: 1,
                borderColor: C.line,
                borderTopWidth: 3,
                borderTopColor: PROGRAM[p.program],
                borderRadius: 3,
                padding: 12,
                marginBottom: 8,
              }}
            >
              <View style={s.row}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Badge program={p.program} />
                  <Text style={[s.h3, { fontSize: 12 }]}>{p.name}</Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: 700, color: C.navy }}>
                  {p.share}
                  {r.percent}
                </Text>
              </View>
              <Text style={{ marginTop: 4, color: C.ink }}>{p.about}</Text>
              {p.minor ? (
                <Text style={{ marginTop: 4 }}>
                  <Text style={{ fontWeight: 600, color: C.navy }}>
                    {r.paths.areaLabel}
                    {r.colon}
                  </Text>
                  {p.minor}
                </Text>
              ) : null}
              {p.cloudNote ? (
                <Text style={{ marginTop: 2 }}>
                  <Marked line={p.cloudNote} markers={m} />
                </Text>
              ) : null}
              <Text style={{ marginTop: 6, fontWeight: 600, color: C.navy }}>
                {r.paths.rolesLabel}
              </Text>
              <Bullets items={p.roles} color={C.teal} />
            </View>
          ))}
          <Text style={s.small}>
            <Marked line={r.paths.rolesSource} markers={m} /> {r.paths.areasNote}
          </Text>
        </Section>

        {/* 8. Open your vision */}
        <Section n={8} title={labels.sections.vision} intro={r.vision.intro}>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }} wrap={false}>
            {r.vision.roles.map((role) => (
              <Text
                key={role}
                style={[
                  s.chip,
                  { backgroundColor: "#ffffff", borderWidth: 1, borderColor: C.line },
                ]}
              >
                {role}
              </Text>
            ))}
          </View>
          <Text style={{ marginTop: 3 }}>
            <Marked line={r.vision.startup} markers={m} />
          </Text>
        </Section>

        {/* 9. Next steps */}
        <View style={s.next} wrap={false}>
          <Text style={[s.eyebrow, { color: C.yellow }]}>09</Text>
          <Text style={[s.h2, { color: "#ffffff" }]}>{r.nextSteps.title}</Text>
          {r.nextSteps.lines.map((line, i) => (
            <View key={i} style={{ flexDirection: "row", marginTop: 6 }}>
              <Text style={{ width: 18, fontSize: 13, fontWeight: 700, color: C.yellow }}>
                {i + 1}
              </Text>
              <Text style={{ flex: 1, color: "#ffffff" }}>{line.text}</Text>
            </View>
          ))}
        </View>

        <Text style={{ marginTop: 14 }}>{r.disclaimer}</Text>

        <View style={s.footer} fixed>
          <Text>{labels.versions}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              labels.page
                .replace("{page}", String(pageNumber))
                .replace("{total}", String(totalPages))
            }
          />
        </View>
      </Page>
    </Document>
  );
}
