import React, { useState } from "react";
import { addDays, addMonths, format, getDaysInMonth, startOfMonth, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getLanguage, Menu } from "obsidian";
import { occurrenceOutcome, type ModifiedInstance, type OccurrenceOutcome } from "../../core/managers/Recurrence/Instances.js";
import type { globalSettingsData } from "../../interfaces/GlobalSettings.js";
import { t } from "../../utils/lang/helper.js";

const outcomes = [
	["completed", "mark-instance-completed", "check"],
	["skipped", "mark-instance-skipped", "skip-forward"],
	["cancelled", "mark-instance-cancelled", "x"],
] as const;

interface Props {
	settings: globalSettingsData;
	instances: ReadonlyMap<string, ModifiedInstance>;
	pending: ReadonlyMap<string, { outcome: OccurrenceOutcome }>;
	onMark: (day: string, outcome: OccurrenceOutcome) => void;
}

export function TaskEditorCompletions({ settings, instances, pending, onMark }: Props) {
	const [month, setMonth] = useState(() => startOfMonth(new Date()));
	const locale = getLanguage();
	const firstDay = startOfWeek(month);
	const weekdays = new Intl.DateTimeFormat(locale, { weekday: "short" });
	const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: "full" });
	const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(month);
	const today = format(new Date(), "yyyy-MM-dd");

	return (
		<details className="tb-editor-completions">
			<summary>{t("completions")}</summary>
			<div className="tb-editor-completions-header">
				<button type="button" className="clickable-icon" aria-label={t("previous-month")} onClick={() => setMonth(previous => addMonths(previous, -1))}>
					<ChevronLeft size={16} />
				</button>
				<span aria-live="polite">{monthLabel}</span>
				<button type="button" className="clickable-icon" aria-label={t("next-month")} onClick={() => setMonth(previous => addMonths(previous, 1))}>
					<ChevronRight size={16} />
				</button>
			</div>
			<div className="tb-editor-completions-grid">
				{Array.from({ length: 7 }, (_, index) => (
					<span key={index} className="tb-editor-completions-weekday">{weekdays.format(addDays(firstDay, index))}</span>
				))}
				{Array.from({ length: month.getDay() }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
				{Array.from({ length: getDaysInMonth(month) }, (_, index) => {
					const date = addDays(month, index);
					const day = format(date, "yyyy-MM-dd");
					const row = instances.get(day);
					const outcome = pending.get(day)?.outcome ?? (row && occurrenceOutcome(settings, row));
					const label = [fullDate.format(date), outcome && t(outcome)].filter(Boolean).join(", ");
					return (
						<button key={day} type="button" className="tb-editor-completions-day"
							data-outcome={outcome} aria-label={label} title={label}
							aria-current={day === today ? "date" : undefined} aria-haspopup="menu"
							onClick={({ currentTarget }) => {
								const menu = new Menu();
								for (const [value, title, icon] of outcomes) {
									menu.addItem(item => item.setTitle(t(title)).setIcon(icon).setChecked(outcome === value)
										.onClick(() => onMark(day, value)));
								}
								const { left, bottom } = currentTarget.getBoundingClientRect();
								menu.showAtPosition({ x: left, y: bottom }, currentTarget.ownerDocument);
							}}
						>{index + 1}</button>
					);
				})}
			</div>
		</details>
	);
}
