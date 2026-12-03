import Link from "next/link";
import { experiences, type ExperiencePhase } from "@/data/experiences";
import Icon from "./Icon";
import "./editorial-pages.css";

const phases: { name: ExperiencePhase; period: string }[] = [
  { name: "Research & Practice", period: "2026.07–2026.12" },
  { name: "Engineering", period: "2026.04–2026.06" },
  { name: "Exploration", period: "2026.01–2026.03" },
  { name: "Foundation", period: "2025.09–2025.12" },
];

export default function Timeline() {
  return (
    <div className="archive-timeline-phases">
      {phases.map((phase, index) => {
        const entries = experiences.filter((exp) => exp.phase === phase.name);
        if (entries.length === 0) return null;

        return (
          <section className="archive-timeline-phase" key={phase.name}>
            <header className="archive-timeline-phase-heading">
              <span className="archive-timeline-phase-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3>{phase.name}</h3>
              <time>{phase.period}</time>
            </header>

            <ol className="archive-timeline-entries">
              {entries.map((exp) => (
                <li
                  key={`${exp.date}-${exp.title}`}
                  data-motion="timeline"
                  className="archive-timeline-entry motion-timeline-row"
                >
                  <time className="archive-timeline-date">{exp.date}</time>
                  <div className="archive-timeline-copy">
                    {exp.link ? (
                      <Link
                        href={exp.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="archive-timeline-link"
                      >
                        <h4>{exp.title}</h4>
                        <Icon name="arrow-up-right" />
                      </Link>
                    ) : (
                      <h4>{exp.title}</h4>
                    )}
                    <p>{exp.description}</p>
                    {exp.tags && (
                      <div className="journal-tags">
                        {exp.tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
