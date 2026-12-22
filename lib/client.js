/**
 * Token Tide (词潮) — browser half. No build step: this file is the bundle.
 * One shared usage/config store feeds the decorative home backdrop, the
 * left-sidebar page, conversation tab, right-sidebar tab, and settings.
 */

window.__ModuleLoader__.load({
	id: "@yuanarcsin/dsh-token-tide",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		const react = require("react");
		const { jsx, jsxs } = require("react/jsx-runtime");
		const reactDom = require("react-dom");

		//#region styles
		const css = [
			".thm_dock{box-sizing:border-box;width:100%;max-width:var(--dsh-composer-card-max-width,780px);margin:0 auto;padding:0;display:flex;flex-direction:column}",
			".thm_backdrop{display:block;width:100%;height:auto;max-width:100%;margin:0 auto;opacity:.5;pointer-events:none;user-select:none}",
			".thm_bgMonth{font-family:inherit;font-size:10px;font-weight:400;fill:var(--dsw-alias-label-tertiary)}",
			".thm_bgWeekday{font-family:inherit;font-size:9px;font-weight:400;fill:var(--dsw-alias-label-caption)}",

			".thm_dash{box-sizing:border-box;flex:1 1 auto;width:100%;min-width:0;min-height:0;height:100%;overflow-y:auto;overflow-x:hidden;padding:30px clamp(24px,4vw,56px) 44px;color:var(--dsw-alias-label-primary);background:transparent;text-align:left;container-type:inline-size}",
			".thm_dash[data-variant=\"tab\"]{height:auto;padding:22px clamp(20px,4vw,44px) 36px}",
			".thm_dash[data-variant=\"right\"]{padding:12px 14px 24px}",
			".thm_inner{width:100%;max-width:1040px;margin:0 auto;display:flex;flex-direction:column;gap:16px}",
			".thm_dash[data-variant=\"right\"] .thm_inner{max-width:none;gap:12px}",
			".thm_mast{display:flex;justify-content:space-between;align-items:center;gap:16px;min-width:0}",
			".thm_brand{display:flex;align-items:center;gap:11px;min-width:0}",
			".thm_brandSub{margin:0;min-width:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}",
			".thm_ghostBtn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:none;padding:5px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;white-space:nowrap;cursor:pointer}",
			".thm_ghostBtn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}",
			".thm_ghostBtn:disabled{opacity:.5;cursor:default}",
			".thm_ghostBtn:focus-visible,.thm_navBtn:focus-visible,.thm_viewBtn:focus-visible,.thm_switch:focus-visible,.thm_paletteBtn:focus-visible,.thm_choiceBtn:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}",
			".thm_refreshIcon{display:inline-flex;align-items:center}",
			".thm_refreshIcon[data-spinning=\"true\"]{animation:thm_spin 1s linear infinite}",
			"@keyframes thm_spin{to{transform:rotate(360deg)}}",

			".thm_statGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}",
			".thm_statCard{box-sizing:border-box;display:flex;flex-direction:column;gap:5px;min-width:0;padding:15px 17px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-base);box-shadow:0 1px 2px rgba(0,0,0,.02)}",
			".thm_statCard[data-accent=\"true\"] .thm_statValue{color:var(--dsw-alias-state-business-primary)}",
			".thm_statLabel{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
			".thm_statValue{font-size:26px;line-height:32px;font-weight:650;letter-spacing:-.015em;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",

			".thm_surface{box-sizing:border-box;display:flex;flex-direction:column;gap:12px;min-width:0;padding:17px 20px 15px;border:1px solid var(--dsw-alias-border-l2);border-radius:20px;background:var(--dsw-alias-bg-base);box-shadow:0 2px 12px rgba(0,0,0,.025)}",
			".thm_surfaceHead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px;min-width:0}",
			".thm_sectionTitle{margin:0;font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}",
			".thm_toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px}",
			".thm_nav{display:inline-flex;align-items:center;gap:1px}",
			".thm_navBtn{width:26px;height:26px;display:inline-grid;place-items:center;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:17px;line-height:1;cursor:pointer}",
			".thm_navBtn:hover:not(:disabled){color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-interactive-bg-hover)}",
			".thm_navBtn:disabled{opacity:.32;cursor:default}",
			".thm_navLabel{min-width:40px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;font-weight:600;font-variant-numeric:tabular-nums}",
			".thm_navLabel[data-month=\"true\"]{min-width:78px}",
			".thm_viewSwitch{display:inline-flex;align-items:center;gap:2px;padding:2px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:transparent}",
			".thm_viewBtn{border:0;border-radius:6px;background:transparent;padding:2px 9px;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:11px;line-height:17px;cursor:pointer}",
			".thm_viewBtn:hover{color:var(--dsw-alias-label-secondary)}",
			".thm_viewBtn[data-active=\"true\"]{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover);font-weight:600}",
			".thm_gridWrap{max-width:100%;overflow-x:auto;padding:1px 0 2px;scrollbar-width:thin}",
			".thm_gridWrap:focus-visible{outline:none}",
			".thm_grid{width:max-content;display:flex;flex-direction:column;gap:2px}",
			".thm_months{display:flex;margin-left:16px}",
			".thm_monthLabel{flex:none;overflow:hidden;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:15px;white-space:nowrap}",
			".thm_row{display:flex;gap:2px}",
			".thm_rowLabel{flex:none;width:16px;color:var(--dsw-alias-label-caption);font-size:9px;line-height:12px;text-align:center}",
			".thm_cell{box-sizing:border-box;width:10px;height:10px;flex:none;border-radius:2px;display:block}",
			".thm_cell[data-day],.thm_day[data-day]{cursor:default}",
			".thm_cell[data-day]:focus-visible,.thm_day[data-day]:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}",
			".thm_dash .thm_grid{gap:3px}",
			".thm_dash .thm_row{gap:3px}",
			".thm_dash .thm_cell{width:12px;height:12px;border-radius:3px}",
			".thm_dash .thm_months{margin-left:18px}",
			".thm_dash .thm_rowLabel{width:18px;font-size:10px;line-height:12px}",

			".thm_monthCal{display:flex;flex-direction:column;gap:4px}",
			".thm_weekHead,.thm_week{display:flex;gap:5px}",
			".thm_weekHeadCell{flex:1;min-width:0;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:15px}",
			".thm_day{box-sizing:border-box;flex:1;min-width:0;height:46px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:7px}",
			".thm_day[data-weekend=\"true\"]:not([data-empty=\"true\"]){background-color:var(--dsw-alias-interactive-bg-hover)}",
			".thm_dayNum{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:14px;font-variant-numeric:tabular-nums}",
			".thm_dayTokens{color:var(--dsw-alias-label-tertiary);font-size:9px;line-height:11px;font-variant-numeric:tabular-nums}",
			".thm_day[data-level=\"2\"] .thm_dayNum,.thm_day[data-level=\"3\"] .thm_dayNum,.thm_day[data-level=\"4\"] .thm_dayNum{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.28)}",
			".thm_day[data-level=\"2\"] .thm_dayTokens,.thm_day[data-level=\"3\"] .thm_dayTokens,.thm_day[data-level=\"4\"] .thm_dayTokens{color:rgba(255,255,255,.82)}",

			".thm_legend{align-self:flex-end;display:flex;align-items:center;justify-content:flex-end;gap:3px;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:14px}",
			".thm_legendCell{box-sizing:border-box;width:9px;height:9px;border-radius:2px}",

			".thm_insights{box-sizing:border-box;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-base);overflow:hidden}",
			".thm_insight{display:flex;flex-direction:column;gap:3px;min-width:0;padding:13px 16px 14px}",
			".thm_insight+.thm_insight{border-left:1px solid var(--dsw-alias-border-l2)}",
			".thm_insightLabel{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}",
			".thm_insightValue{font-size:15px;line-height:22px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}",

			".thm_notice{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}",
			".thm_notice[data-error=\"true\"]{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}",

			".thm_tip{position:fixed;z-index:1100;box-sizing:border-box;min-width:192px;max-width:282px;padding:9px 11px 10px;border:0;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-specific-menu,#fff);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent,0 8px 32px rgba(0,0,0,.16));color:var(--dsw-alias-label-secondary);cursor:default;font-size:11px;line-height:16px;text-align:left;font-weight:400;pointer-events:auto}",
			".thm_tipHead{color:var(--dsw-alias-label-primary);font-weight:600}",
			".thm_tipTotal{align-items:baseline;gap:5px;margin-top:1px;display:flex}",
			".thm_tipTotalValue{color:var(--dsw-alias-label-primary);font-weight:600;font-variant-numeric:tabular-nums}",
			".thm_tipUnit{color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:14px}",
			".thm_tipBreak{margin-top:5px;display:flex;flex-direction:column;gap:1px}",
			".thm_tipExtra{margin-top:4px;display:flex;flex-direction:column;gap:1px}",
			".thm_tipRow{display:flex;justify-content:space-between;gap:14px}",
			".thm_tipKey{color:var(--dsw-alias-label-tertiary)}",
			".thm_tipVal{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;text-align:right}",
			".thm_tipRule{border-top:.5px solid var(--dsw-alias-border-l2);margin:6px 0 4px}",
			".thm_tipCaption{color:var(--dsw-alias-label-tertiary);margin-bottom:2px;font-size:10px;line-height:14px}",
			".thm_tipModels{max-height:142px;overscroll-behavior:contain;display:flex;flex-direction:column;gap:2px;overflow-y:auto}",
			".thm_tipModel{display:flex;align-items:baseline;gap:8px}",
			".thm_tipModelName{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}",
			".thm_tipModelVal{flex:none;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}",
			".thm_tipEmpty{color:var(--dsw-alias-label-tertiary)}",

			".thm_settings{box-sizing:border-box;display:flex;flex-direction:column;gap:14px;width:100%;max-width:760px;padding-bottom:24px;color:var(--dsw-alias-label-primary);text-align:left}",
			".thm_settingsHead{display:flex;align-items:center;gap:10px;min-width:0}",
			".thm_brandMark{box-sizing:border-box;width:34px;height:34px;flex:none;display:grid;place-items:center;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}",
			".thm_settingsTitle{margin:0;font-size:20px;line-height:28px;font-weight:650;color:var(--dsw-alias-label-primary)}",
			".thm_setCard{box-sizing:border-box;display:flex;flex-direction:column;gap:11px;padding:15px 18px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-base)}",
			".thm_setCardHead{display:flex;flex-direction:column;gap:2px}",
			".thm_setCardTitle{margin:0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:19px;font-weight:600}",
			".thm_setCardHint{margin:0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:17px}",
			".thm_toggleList{display:flex;flex-direction:column}",
			".thm_toggleRow{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:9px 0}",
			".thm_toggleRow:first-child{padding-top:0}",
			".thm_toggleRow:last-child{padding-bottom:0}",
			".thm_toggleRow+.thm_toggleRow{border-top:.5px solid var(--dsw-alias-border-l2)}",
			".thm_toggleLabel{font-size:12px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary)}",
			".thm_switch{position:relative;flex:none;box-sizing:border-box;width:36px;height:22px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);cursor:pointer;transition:background-color .16s ease,border-color .16s ease}",
			".thm_switch::after{content:\"\";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-bg-base);box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .16s ease}",
			".thm_switch[aria-checked=\"true\"]{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary)}",
			".thm_switch[aria-checked=\"true\"]::after{transform:translateX(14px)}",
			".thm_switch:disabled{opacity:.5;cursor:default}",
			".thm_settingsNote{margin:0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:17px}",
			".thm_setGroup{display:flex;flex-direction:column;gap:7px}",
			".thm_setGroup+.thm_setGroup{margin-top:4px;padding-top:11px;border-top:.5px solid var(--dsw-alias-border-l2)}",
			".thm_setGroupLabel{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:17px;font-weight:500}",
			".thm_paletteGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}",
			".thm_paletteBtn{box-sizing:border-box;display:flex;align-items:center;gap:8px;min-width:0;padding:7px 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;text-align:left;cursor:pointer}",
			".thm_paletteBtn:hover:not(:disabled){border-color:var(--dsw-alias-label-dimmed);background:var(--dsw-alias-interactive-bg-hover)}",
			".thm_paletteBtn[data-active=\"true\"]{border-color:var(--dsw-alias-state-business-primary);box-shadow:inset 0 0 0 1px var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary);font-weight:500}",
			".thm_paletteBtn:disabled,.thm_choiceBtn:disabled{opacity:.55;cursor:default}",
			".thm_paletteCells{display:inline-flex;flex:none;gap:2px}",
			".thm_paletteCell{width:9px;height:9px;border-radius:2px}",
			".thm_paletteLabel{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
			".thm_choiceRow{display:flex;align-items:center;justify-content:space-between;gap:16px}",
			".thm_choiceBtns{align-self:flex-start;display:inline-flex;flex:none;gap:2px;padding:2px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px}",
			".thm_choiceBtn{border:0;border-radius:6px;background:transparent;padding:3px 11px;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:11px;line-height:17px;cursor:pointer}",
			".thm_choiceBtn:hover:not(:disabled){color:var(--dsw-alias-label-secondary)}",
			".thm_choiceBtn[data-active=\"true\"]{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover);font-weight:600}",
			".thm_settingsError{margin:0;color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:17px}",

			".thm_dash[data-variant=\"right\"] .thm_statGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}",
			".thm_dash[data-variant=\"right\"] .thm_statCard{padding:10px 11px 9px;border-radius:13px;gap:2px}",
			".thm_dash[data-variant=\"right\"] .thm_statLabel{font-size:10px;line-height:14px}",
			".thm_dash[data-variant=\"right\"] .thm_statValue{font-size:21px;line-height:27px}",
			".thm_dash[data-variant=\"right\"] .thm_brand{gap:8px}",
			".thm_dash[data-variant=\"right\"] .thm_brandMark{width:30px;height:30px;border-radius:9px}",
			".thm_dash[data-variant=\"right\"] .thm_brandSub{font-size:10px;line-height:15px}",
			".thm_dash[data-variant=\"right\"] .thm_grid{gap:2px}",
			".thm_dash[data-variant=\"right\"] .thm_row{gap:2px}",
			".thm_dash[data-variant=\"right\"] .thm_cell{width:10px;height:10px;border-radius:2px}",
			".thm_dash[data-variant=\"right\"] .thm_months{margin-left:16px}",
			".thm_dash[data-variant=\"right\"] .thm_rowLabel{width:16px;font-size:9px}",
			".thm_dash[data-variant=\"right\"] .thm_surface{padding:13px 14px 12px;border-radius:16px;gap:10px}",
			".thm_dash[data-variant=\"right\"] .thm_sectionTitle{font-size:13px}",
			".thm_dash[data-variant=\"right\"] .thm_toolbar{gap:5px}",
			".thm_dash[data-variant=\"right\"] .thm_day{height:36px;border-radius:6px}",
			".thm_dash[data-variant=\"right\"] .thm_dayNum{font-size:10px}",
			".thm_dash[data-variant=\"right\"] .thm_dayTokens{font-size:8px}",
			".thm_dash[data-variant=\"right\"] .thm_insights{grid-template-columns:minmax(0,1fr)}",
			".thm_dash[data-variant=\"right\"] .thm_insight{padding:10px 12px}",
			".thm_dash[data-variant=\"right\"] .thm_insight+.thm_insight{border-left:0;border-top:1px solid var(--dsw-alias-border-l2)}",
			".thm_dash[data-variant=\"right\"] .thm_insightValue{font-size:13px;line-height:19px}",

			"@container (max-width:780px){",
			"  .thm_dash:not([data-variant=\"right\"]) .thm_statGrid{grid-template-columns:repeat(2,minmax(0,1fr))}",
			"}",
			"@container (max-width:560px){",
			"  .thm_dash:not([data-variant=\"right\"]) .thm_insights{grid-template-columns:minmax(0,1fr)}",
			"  .thm_dash:not([data-variant=\"right\"]) .thm_insight+.thm_insight{border-left:0;border-top:1px solid var(--dsw-alias-border-l2)}",
			"}",
			"@container (max-width:360px){",
			"  .thm_dash[data-variant=\"right\"] .thm_statGrid{grid-template-columns:minmax(0,1fr)}",
			"}",
			"@media (prefers-reduced-motion:reduce){",
			"  .thm_switch,.thm_switch::after,.thm_refreshIcon[data-spinning=\"true\"]{transition:none;animation:none}",
			"}"
		].join("");

		const styleTagId = "@yuanarcsin/dsh-token-tide/style.css";
		/** Install the stylesheet while the plugin is active; HMR cleanup removes it. */
		function installStyles() {
			if (typeof document === "undefined") return () => {};
			let tag = document.querySelector("style[data-plugin-css=" + JSON.stringify(styleTagId) + "]");
			if (tag === null) {
				tag = document.createElement("style");
				tag.dataset.plugin = "@yuanarcsin/dsh-token-tide";
				tag.dataset.pluginCss = styleTagId;
				tag.textContent = css;
				document.head.appendChild(tag);
			}
			return () => { if (tag.isConnected) tag.remove(); };
		}
		//#endregion

		//#region locale
		const NS = "tokenTide";
		const zh = {
			title: "词潮",
			brandSub: "计量DeepSeek Harness中的token用量。",
			tokenUnit: "zh",
			tokenWan: "万",
			tokenYi: "亿",
			currency: "CNY",
			refresh: "刷新",
			loading: "加载中…",
			error: "用量统计暂不可用",
			retry: "重试",
			prevYear: "上一年",
			nextYear: "下一年",
			prevMonth: "上一月",
			nextMonth: "下一月",
			viewYear: "年",
			viewMonth: "月",
			viewLabel: "视图",
			less: "少",
			more: "多",
			cellTokens: "{date} · {tokens} tokens",
			weekdayLabel: ["一", "二", "三", "四", "五", "六", "日"],
			monthName: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
			dayLabel: (monthName, day) => monthName + day + "日",
			monthYear: (year, monthName) => year + "年" + monthName,
			tipDate: (year, monthName, day) => year + "年" + monthName + day + "日",
			levelLegend: ["0", "<1M", "1M–10M", "10M–100M", "≥100M"],
			heatmapTitle: "用量热力图",
			equivalentSpend: "等效消费",
			equivalentSpendHint: "参考价估算 · 非账单",
			totalTokensLabel: "累计 token",
			activeTime: "使用时长",
			activeTimeHint: "按事件间隔估算",
			activeDaysLabel: "活跃天数",
			peakDay: "用量峰值日",
			dailyAverage: "日均用量",
			topModel: "最常用模型",
			noRecords: "暂无记录",
			noUsageYet: "还没有用量记录，先去聊两句吧。",
			refreshFailed: "刷新失败，显示的是上次成功的数据。",
			tipActiveTime: "使用时长",
			tipCost: "等效消费",
			tipInput: "输入",
			tipOutput: "输出",
			tipCacheRead: "缓存读",
			tipCacheWrite: "缓存写",
			tipByModel: "分模型",
			tipEmpty: "当天没有用量",
			unitMinute: "分钟",
			unitHour: "小时",
			durationLessMinute: "不足 1 分钟",
			navPanel: "词潮",
			navTab: "词潮",
			rightbarGuide: "查看用量热力图、等效消费与使用趋势。",
			sectionLabel: "词潮",
			settingsLanguageTitle: "语言",
			settingsLanguageHint: "界面文案与数字单位",
			settingsLanguageAuto: "跟随系统",
			settingsLanguageZh: "中文",
			settingsLanguageEn: "English",
			settingsVisibilityTitle: "显示位置",
			settingsHomeLabel: "新会话首页",
			settingsLeftLabel: "左侧栏",
			settingsRightLabel: "右侧栏",
			settingsSessionTabNote: "会话顶部的「词潮」标签始终保留。",
			settingsAppearanceTitle: "外观",
			settingsScheme: "配色方案",
			settingsDefaultView: "详情默认视图",
			settingsGreen: "绿色",
			settingsBlue: "蓝色",
			settingsOrange: "橙色",
			settingsRed: "红色",
			settingsPurple: "紫色",
			settingsTeal: "青色",
			settingsSaveFailed: "保存失败，已恢复服务端的值，请重试。",
			settingsUnavailable: "配置暂不可用，当前显示默认值。"
		};
		const en = {
			title: "Token Tide",
			brandSub: "Measures token usage inside DeepSeek Harness.",
			tokenUnit: "compact",
			tokenWan: "wan",
			tokenYi: "yi",
			currency: "USD",
			refresh: "Refresh",
			loading: "Loading…",
			error: "Usage stats unavailable",
			retry: "Retry",
			prevYear: "Previous year",
			nextYear: "Next year",
			prevMonth: "Previous month",
			nextMonth: "Next month",
			viewYear: "Year",
			viewMonth: "Month",
			viewLabel: "View",
			less: "Less",
			more: "More",
			cellTokens: "{date} · {tokens} tokens",
			weekdayLabel: ["M", "T", "W", "T", "F", "S", "S"],
			monthName: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
			dayLabel: (monthName, day) => monthName + " " + day,
			monthYear: (year, monthName) => monthName + " " + year,
			tipDate: (year, monthName, day) => monthName + " " + day + ", " + year,
			levelLegend: ["0", "<1M", "1M–10M", "10M–100M", "≥100M"],
			heatmapTitle: "Usage heatmap",
			equivalentSpend: "Equivalent spend",
			equivalentSpendHint: "USD estimate at ¥7.20/$ · not a bill",
			totalTokensLabel: "Total tokens",
			activeTime: "Active time",
			activeTimeHint: "Estimated from event gaps",
			activeDaysLabel: "Active days",
			peakDay: "Peak day",
			dailyAverage: "Daily average",
			topModel: "Top model",
			noRecords: "No records yet",
			noUsageYet: "No usage recorded yet—start a conversation first.",
			refreshFailed: "Refresh failed; showing the last successful data.",
			tipActiveTime: "Active time",
			tipCost: "Equivalent spend",
			tipInput: "Input",
			tipOutput: "Output",
			tipCacheRead: "Cache read",
			tipCacheWrite: "Cache write",
			tipByModel: "By model",
			tipEmpty: "No usage on this day",
			unitMinute: "min",
			unitHour: "h",
			durationLessMinute: "under 1 min",
			navPanel: "Token Tide",
			navTab: "Token Tide",
			rightbarGuide: "See your token usage, equivalent spend, and activity at a glance.",
			sectionLabel: "Token Tide",
			settingsLanguageTitle: "Language",
			settingsLanguageHint: "Interface text and number units",
			settingsLanguageAuto: "Follow system",
			settingsLanguageZh: "中文",
			settingsLanguageEn: "English",
			settingsVisibilityTitle: "Visibility",
			settingsHomeLabel: "New-session home",
			settingsLeftLabel: "Left sidebar",
			settingsRightLabel: "Right sidebar",
			settingsSessionTabNote: "The Token Tide conversation tab always stays available.",
			settingsAppearanceTitle: "Appearance",
			settingsScheme: "Color scheme",
			settingsDefaultView: "Default detail view",
			settingsGreen: "Green",
			settingsBlue: "Blue",
			settingsOrange: "Orange",
			settingsRed: "Red",
			settingsPurple: "Purple",
			settingsTeal: "Teal",
			settingsSaveFailed: "Save failed; the server value was restored. Please try again.",
			settingsUnavailable: "Settings are temporarily unavailable; showing defaults."
		};
		//#endregion

		//#region helpers
		function interpolate(template, params) {
			if (typeof template !== "string") return String(template ?? "");
			if (params === void 0) return template;
			return template.replace(/\{(\w+)\}/g, (match, key) => (Object.hasOwn(params, key) ? String(params[key]) : match));
		}

		function fmt(n) {
			return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
		}

		function fmtCompact(n) {
			const value = Number(n) || 0;
			if (value < 1000) return String(Math.round(value));
			if (value < 1000000) return (value / 1000).toFixed(value < 10000 ? 1 : 0) + "k";
			if (value < 1000000000) return (value / 1000000).toFixed(value < 10000000 ? 1 : 0) + "m";
			return (value / 1000000000).toFixed(value < 10000000000 ? 1 : 0) + "b";
		}

		/** Fixed display conversion for the illustrative CNY reference price table. */
		const CNY_PER_USD = 7.2;

		function currencyOf(locale) {
			const value = typeof locale === "function" ? locale("currency") : locale;
			return value === "USD" ? "USD" : "CNY";
		}

		function fmtCost(n, locale) {
			const usd = currencyOf(locale) === "USD";
			const value = Number(n);
			if (!Number.isFinite(value) || value <= 0) return (usd ? "$" : "¥") + "0.00";
			const shown = usd ? value / CNY_PER_USD : value;
			return (usd ? "$" : "¥") + shown.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
		}

		function fmtCostCompact(n, locale) {
			const usd = currencyOf(locale) === "USD";
			const value = Number(n);
			if (!Number.isFinite(value) || value <= 0) return (usd ? "$" : "¥") + "0";
			const shown = usd ? value / CNY_PER_USD : value;
			if (shown >= 1000) return (usd ? "$" : "¥") + Math.round(shown).toLocaleString("en-US");
			if (shown >= 100) return (usd ? "$" : "¥") + shown.toFixed(1);
			return (usd ? "$" : "¥") + shown.toFixed(2);
		}

		function groupFixed(value, digits) {
			let shown = value.toFixed(digits);
			if (shown.includes(".")) shown = shown.replace(/0+$/, "").replace(/\.$/, "");
			const [whole, fraction] = shown.split(".");
			return fmt(whole) + (fraction === void 0 ? "" : "." + fraction);
		}

		function fmtTokenCount(n, t) {
			const value = Number(n) || 0;
			if (t("tokenUnit") !== "zh") return fmtCompact(value);
			const abs = Math.abs(value);
			if (abs >= 100000000) return groupFixed(value / 100000000, 2) + " " + t("tokenYi");
			if (abs >= 10000) return groupFixed(value / 10000, 2) + " " + t("tokenWan");
			return fmt(Math.round(value));
		}

		function fmtDuration(ms, t) {
			const value = Number(ms);
			if (!Number.isFinite(value) || value <= 0) return "0 " + t("unitMinute");
			const minutes = Math.round(value / 60000);
			if (minutes < 1) return t("durationLessMinute");
			if (minutes < 60) return String(minutes) + " " + t("unitMinute");
			const hours = value / 3600000;
			if (hours < 100) return hours.toFixed(1) + " " + t("unitHour");
			return Math.round(hours).toLocaleString("en-US") + " " + t("unitHour");
		}

		function dayKey(timeMs) {
			const date = new Date(timeMs);
			return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
		}

		function monthKey(timeMs) {
			const date = new Date(timeMs);
			return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
		}

		function monthOfDateKey(key) {
			return key.slice(0, 7);
		}

		function shiftMonthKey(key, delta) {
			const [year, month] = key.split("-").map(Number);
			if (!Number.isFinite(year) || !Number.isFinite(month)) return key;
			return monthKey(new Date(year, month - 1 + delta, 1).getTime());
		}

		let runtimeLanguage = null;

		function browserLanguage() {
			const candidates = typeof navigator !== "undefined"
				? [...(navigator.languages ?? []), navigator.language].filter(Boolean)
				: [];
			return candidates.some((tag) => tag.toLowerCase().startsWith("zh")) ? "zh" : "en";
		}

		function uiLanguage() {
			const preferred = configStore?.getSnapshot?.().language ?? "auto";
			if (preferred === "zh" || preferred === "en") return preferred;
			return runtimeLanguage ?? browserLanguage();
		}

		function uiDict() {
			return uiLanguage() === "zh" ? zh : en;
		}

		function dictOf(t) {
			return typeof t === "function" ? t : (key) => zh[key] ?? key;
		}

		function dateLabel(key, dict = uiDict()) {
			const [, month, day] = key.split("-").map(Number);
			return dict.dayLabel(dict.monthName[month - 1], day);
		}

		function monthLabelFull(key, dict = uiDict()) {
			const [year, month] = key.split("-").map(Number);
			return dict.monthYear(year, dict.monthName[month - 1]);
		}

		function dateFullLabel(key, dict = uiDict()) {
			const [year, month, day] = key.split("-").map(Number);
			return dict.tipDate(year, dict.monthName[month - 1], day);
		}

		/** Fold the endpoint rows once into the maps and summary values the UI uses. */
		function buildDayDetails(days, now) {
			const details = new Map();
			const tokensByDay = new Map();
			const modelTotals = new Map();
			let minYear = new Date(now).getFullYear();
			let minMonth = monthKey(now);
			let totalTokens = 0;
			let totalCostCny = 0;
			let totalActiveMs = 0;
			let activeDays = 0;
			let peakDay = null;
			let latestMonth = null;
			for (const day of Array.isArray(days) ? days : []) {
				if (day === null || typeof day !== "object" || typeof day.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day.date)) continue;
				const tokens = Number(day.tokens) || 0;
				const activeMs = Math.max(0, Number(day.activeMs) || 0);
				details.set(day.date, day);
				tokensByDay.set(day.date, tokens);
				totalTokens += tokens;
				totalCostCny += Math.max(0, Number(day.costCny) || 0);
				totalActiveMs += activeMs;
				if (tokens > 0 || activeMs > 0) activeDays += 1;
				if (tokens > 0 && (peakDay === null || tokens > (Number(peakDay.tokens) || 0))) peakDay = day;
				const year = Number(day.date.slice(0, 4));
				if (Number.isFinite(year) && year < minYear) minYear = year;
				const month = monthOfDateKey(day.date);
				if (month < minMonth) minMonth = month;
				if (tokens > 0 && (latestMonth === null || month > latestMonth)) latestMonth = month;
				for (const model of Array.isArray(day.models) ? day.models : []) {
					if (model === null || typeof model !== "object" || typeof model.model !== "string" || model.model.length === 0) continue;
					const modelTokens = Number(model.tokens) || 0;
					if (modelTokens > 0) modelTotals.set(model.model, (modelTotals.get(model.model) ?? 0) + modelTokens);
				}
			}
			let topModel = null;
			for (const [name, tokens] of modelTotals) {
				if (topModel === null || tokens > topModel.tokens) topModel = { name, tokens };
			}
			return {
				now,
				details,
				tokensByDay,
				minYear,
				minMonth,
				totalTokens,
				totalCostCny,
				totalActiveMs,
				activeDays,
				peakDay,
				topModel,
				rollingGrid: latestMonth === null ? null : buildRollingYearGrid(tokensByDay, now, latestMonth)
			};
		}

		/** Normalize one tooltip's model list (biggest first, junk dropped). */
		function modelRows(detail) {
			const models = Array.isArray(detail?.models) ? detail.models : [];
			return models
				.filter((model) => model !== null && typeof model === "object" && typeof model.model === "string" && model.model.length > 0)
				.map((model) => ({ name: model.model, tokens: Number(model.tokens) || 0 }))
				.sort((left, right) => right.tokens - left.tokens);
		}

		function shortModelName(name) {
			const value = String(name ?? "");
			const slash = value.indexOf("/");
			return slash >= 0 ? value.slice(slash + 1) : value;
		}

		const VIEW_MODES = ["year", "month"];
		const LANGUAGE_MODES = ["auto", "zh", "en"];
		const EMPTY_DETAILS = new Map();

		function heroBlankOf(session) {
			return session !== void 0 && session !== null && (typeof session.blank === "boolean" ? session.blank === true : session.composerPhase === "blank");
		}

		async function fetchJson(path) {
			const response = await fetch(path, { headers: { accept: "application/json" } });
			if (!response.ok) throw new Error("HTTP " + response.status);
			const payload = await response.json();
			if (payload === null || typeof payload !== "object") throw new Error("unexpected response");
			return payload;
		}
		//#endregion

		//#region stores
		const CONFIG_DEFAULTS = Object.freeze({
			colorScheme: "green",
			defaultView: "year",
			language: "auto",
			showOnHome: true,
			showInLeftSidebar: true,
			showInRightSidebar: true
		});

		function sanitizeScheme(value) {
			if (typeof value !== "string") return CONFIG_DEFAULTS.colorScheme;
			const scheme = value.trim();
			return scheme.length > 0 && scheme.length <= 32 ? scheme : CONFIG_DEFAULTS.colorScheme;
		}

		function sanitizeView(value) {
			const view = typeof value === "string" ? value.trim() : "";
			return VIEW_MODES.includes(view) ? view : CONFIG_DEFAULTS.defaultView;
		}

		function sanitizeLanguage(value) {
			const language = typeof value === "string" ? value.trim() : "";
			return LANGUAGE_MODES.includes(language) ? language : CONFIG_DEFAULTS.language;
		}

		function sanitizeVisibility(value, fallback) {
			return typeof value === "boolean" ? value : fallback;
		}

		const CONFIG_SANITIZERS = {
			colorScheme: sanitizeScheme,
			defaultView: sanitizeView,
			language: sanitizeLanguage,
			showOnHome: (value) => sanitizeVisibility(value, CONFIG_DEFAULTS.showOnHome),
			showInLeftSidebar: (value) => sanitizeVisibility(value, CONFIG_DEFAULTS.showInLeftSidebar),
			showInRightSidebar: (value) => sanitizeVisibility(value, CONFIG_DEFAULTS.showInRightSidebar)
		};

		function createConfigStore(scope) {
			const listeners = new Set();
			let snapshot = { status: "loading", ...CONFIG_DEFAULTS };
			const compute = () => {
				const state = scope.getSnapshot();
				if (state === void 0 || state === null || state.status !== "ready" || state.value === void 0 || state.value === null) {
					return { status: state === void 0 || state === null ? "unavailable" : state.status, ...CONFIG_DEFAULTS };
				}
				const value = state.value;
				const next = { status: state.status };
				for (const [field, sanitize] of Object.entries(CONFIG_SANITIZERS)) next[field] = sanitize(value[field]);
				return next;
			};
			const notify = () => {
				snapshot = compute();
				for (const listener of [...listeners]) {
					try { listener(); } catch { /* contained */ }
				}
			};
			const unsubscribe = scope.subscribe(notify);
			snapshot = compute();
			return {
				getSnapshot: () => snapshot,
				subscribe: (listener) => {
					listeners.add(listener);
					return () => listeners.delete(listener);
				},
				set: async (patch) => {
					for (const [field, sanitize] of Object.entries(CONFIG_SANITIZERS)) {
						if (Object.hasOwn(patch, field)) await scope.set(field, sanitize(patch[field]));
					}
				},
				dispose: () => unsubscribe()
			};
		}

		let configStore = null;

		const USAGE_PATH = "/api/token-tide/usage";
		let usageSnapshot = { status: "idle", data: null, analysis: null, error: null, loading: false };
		const usageListeners = new Set();
		let usagePollTimer = null;
		let usageVisibilityBound = false;
		let usageInflight = null;
		let usageFetchedAt = 0;

		function emitUsage() {
			for (const listener of [...usageListeners]) {
				try { listener(); } catch { /* contained */ }
			}
		}

		function refreshUsage() {
			if (usageInflight !== null) return usageInflight;
			usageSnapshot = { ...usageSnapshot, status: usageSnapshot.data === null ? "loading" : usageSnapshot.status, error: null, loading: true };
			emitUsage();
			usageInflight = (async () => {
				try {
					const data = await fetchJson(USAGE_PATH);
					const analysis = buildDayDetails(data?.days, Date.now());
					usageSnapshot = { status: "ready", data, analysis, error: null, loading: false };
					usageFetchedAt = Date.now();
				} catch (error) {
					usageSnapshot = {
						status: usageSnapshot.data === null ? "error" : "ready",
						data: usageSnapshot.data,
						analysis: usageSnapshot.analysis,
						error: error instanceof Error ? error.message : String(error),
						loading: false
					};
				} finally {
					usageInflight = null;
					emitUsage();
				}
			})();
			return usageInflight;
		}

		function onUsageVisibility() {
			if (typeof document !== "undefined" && document.visibilityState === "visible" && usageListeners.size > 0) void refreshUsage();
		}

		function subscribeUsage(listener) {
			usageListeners.add(listener);
			if (usageListeners.size === 1) {
				if (usagePollTimer === null && typeof window !== "undefined" && typeof window.setInterval === "function") {
					usagePollTimer = window.setInterval(() => { void refreshUsage(); }, 5 * 60 * 1000);
				}
				if (!usageVisibilityBound && typeof document !== "undefined") {
					document.addEventListener("visibilitychange", onUsageVisibility);
					usageVisibilityBound = true;
				}
				if (usageSnapshot.status === "idle" || (usageSnapshot.data === null && usageSnapshot.status !== "loading") || Date.now() - usageFetchedAt > 5 * 60 * 1000) {
					void refreshUsage();
				}
			}
			return () => {
				usageListeners.delete(listener);
				if (usageListeners.size === 0) {
					if (usagePollTimer !== null) {
						window.clearInterval(usagePollTimer);
						usagePollTimer = null;
					}
					if (usageVisibilityBound && typeof document !== "undefined") {
						document.removeEventListener("visibilitychange", onUsageVisibility);
						usageVisibilityBound = false;
					}
				}
			};
		}

		function useUsage() {
			return react.useSyncExternalStore(subscribeUsage, () => usageSnapshot);
		}
		//#endregion

		const COLOR_SCHEMES = {
			green: ["rgba(128,128,128,0.15)", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
			blue: ["rgba(128,128,128,0.15)", "#c6dbef", "#6baed6", "#3182bd", "#08519c"],
			orange: ["rgba(128,128,128,0.15)", "#fdd0a2", "#fdae6b", "#fd8d3c", "#d94801"],
			red: ["rgba(128,128,128,0.15)", "#fcbba1", "#fc9272", "#fb6a4a", "#cb181d"],
			purple: ["rgba(128,128,128,0.15)", "#bcbddc", "#9e9ac8", "#807dba", "#6a51a3"],
			teal: ["rgba(128,128,128,0.15)", "#99f6e4", "#2dd4bf", "#14b8a6", "#0f766e"]
		};

		function levelOf(tokens) {
			if (tokens <= 0) return 0;
			if (tokens < 1e6) return 1;
			if (tokens < 1e7) return 2;
			if (tokens < 1e8) return 3;
			return 4;
		}

		//#region date grids
		function startOfWeek(date) {
			const value = new Date(date.getFullYear(), date.getMonth(), date.getDate());
			value.setDate(value.getDate() - ((value.getDay() + 6) % 7));
			return value;
		}

		function buildWeeks(dayMap, start, end, now) {
			const startKey = dayKey(start.getTime());
			const endKey = dayKey(end.getTime());
			const todayKey = dayKey(now);
			const cursor = startOfWeek(start);
			const columns = [];
			let firstKey = null;
			let lastKey = null;
			while (cursor.getTime() <= end.getTime()) {
				const cells = [];
				for (let row = 0; row < 7; row += 1) {
					const key = dayKey(cursor.getTime());
					const day = cursor.getDate();
					cursor.setDate(cursor.getDate() + 1);
					if (key < startKey || key > endKey) {
						cells.push(null);
						continue;
					}
					if (firstKey === null) firstKey = key;
					lastKey = key;
					const tokens = key > todayKey ? 0 : (dayMap?.get(key) ?? 0);
					cells.push({ key, tokens, level: levelOf(tokens), day });
				}
				const first = cells.find((cell) => cell !== null);
				columns.push({ month: monthOfDateKey(first.key), cells });
			}
			return { columns, firstKey, lastKey, startKey, endKey };
		}

		function monthStartsOf(columns) {
			const starts = [];
			for (let index = 0; index < columns.length; index += 1) {
				if (index === 0 || columns[index].month !== columns[index - 1].month) starts.push({ month: columns[index].month, index });
			}
			return starts;
		}

		/** Calendar-year grid (Jan 1–Dec 31, Monday-first weeks). */
		function buildGrid(dayMap, now, year) {
			const gridYear = year ?? new Date(now).getFullYear();
			const start = new Date(gridYear, 0, 1);
			const end = new Date(gridYear, 11, 31);
			const built = buildWeeks(dayMap, start, end, now);
			return { ...built, monthStarts: monthStartsOf(built.columns) };
		}

		/** One month's calendar; cells also carry their day-of-month number. */
		function buildMonthGrid(dayMap, now, month) {
			const target = month ?? monthKey(now);
			const [year, monthNumber] = target.split("-").map(Number);
			const start = new Date(year, monthNumber - 1, 1);
			const end = new Date(year, monthNumber, 0);
			const built = buildWeeks(dayMap, start, end, now);
			return {
				month: target,
				weeks: built.columns.map((column) => column.cells),
				weekdays: 7,
				firstKey: built.firstKey,
				lastKey: built.lastKey,
				startKey: built.startKey,
				endKey: built.endKey
			};
		}

		/** Trim leading/trailing blank weeks for the compact right-sidebar year view. */
		function compactYearGrid(grid) {
			const hasData = (column) => column.cells.some((cell) => cell !== null && cell.tokens > 0);
			const first = grid.columns.findIndex(hasData);
			if (first < 0) return null;
			let last = grid.columns.length - 1;
			while (last > first && !hasData(grid.columns[last])) last -= 1;
			const columns = grid.columns.slice(first, last + 1);
			const cells = columns.flatMap((column) => column.cells).filter((cell) => cell !== null);
			return {
				columns,
				monthStarts: monthStartsOf(columns),
				firstKey: cells[0]?.key ?? null,
				lastKey: cells.at(-1)?.key ?? null,
				trimmedStart: first,
				trimmedEnd: grid.columns.length - 1 - last
			};
		}

		function latestUsageMonth(dayMap) {
			let latest = null;
			if (dayMap && typeof dayMap.forEach === "function") {
				for (const [key, tokens] of dayMap) {
					if (Number(tokens) > 0 && (latest === null || key > latest)) latest = key;
				}
			}
			return latest === null ? null : monthOfDateKey(latest);
		}

		/** Twelve natural months ending at the latest month with token usage. */
		function buildRollingYearGrid(dayMap, now, endMonth) {
			if (typeof endMonth !== "string" || !/^\d{4}-\d{2}$/.test(endMonth)) return null;
			const [endYear, endMonthNumber] = endMonth.split("-").map(Number);
			if (!Number.isInteger(endYear) || endMonthNumber < 1 || endMonthNumber > 12) return null;
			const start = new Date(endYear, endMonthNumber - 12, 1);
			const end = new Date(endYear, endMonthNumber, 0);
			const built = buildWeeks(dayMap, start, end, now);
			const monthStarts = monthStartsOf(built.columns);
			if (monthStarts.length !== 12) return null;
			return { ...built, monthStarts, endMonth };
		}

		function gridHasCell(grid, key) {
			return grid !== null && typeof key === "string" && grid.firstKey !== null && key >= grid.firstKey && key <= grid.lastKey;
		}
		//#endregion

		//#region charts
		const RollingYearBackdrop = react.memo(function RollingYearBackdrop({ grid, palette, locale: localeProp }) {
			const locale = localeProp ?? uiDict();
			const cell = 12;
			const gap = 2;
			const left = 18;
			const top = 17;
			const columnCount = grid.columns.length;
			const width = left + columnCount * cell + Math.max(0, columnCount - 1) * gap;
			const height = top + 7 * cell + 6 * gap;
			return jsxs("svg", {
				className: "thm_backdrop",
				viewBox: "0 0 " + width + " " + height,
				role: "presentation",
				"aria-hidden": "true",
				focusable: "false",
				style: { maxWidth: width + "px" },
				children: [
					...grid.monthStarts.map((entry) => jsx("text", {
						className: "thm_bgMonth",
						x: left + entry.index * (cell + gap),
						y: 10,
						children: locale.monthName[Number(entry.month.slice(5)) - 1]
					}, "month-" + entry.month)),
					...Array.from({ length: 7 }, (_, row) => jsx("text", {
						className: "thm_bgWeekday",
						x: left / 2,
						y: top + row * (cell + gap) + 10,
						textAnchor: "middle",
						children: locale.weekdayLabel[row] ?? ""
					}, "weekday-" + row)),
					...grid.columns.flatMap((column, columnIndex) => column.cells.map((item, row) => item === null ? null : jsx("rect", {
						x: left + columnIndex * (cell + gap),
						y: top + row * (cell + gap),
						width: cell,
						height: cell,
						rx: 2.5,
						fill: palette[item.level]
					}, "day-" + item.key)))
				]
			});
		});

		const YearGrid = react.memo(function YearGrid({ grid, locale, palette, pitch, tabbableKey }) {
			return jsxs("div", {
				className: "thm_grid",
				children: [
					jsx("div", {
						className: "thm_months",
						children: grid.monthStarts.map((entry, index) => {
							const span = index + 1 < grid.monthStarts.length ? grid.monthStarts[index + 1].index - entry.index : grid.columns.length - entry.index;
							return jsx("span", {
								className: "thm_monthLabel",
								style: { width: span * pitch },
								children: locale.monthName[Number(entry.month.slice(5)) - 1]
							}, entry.month + "-" + entry.index);
						})
					}),
					...Array.from({ length: 7 }, (_, row) => jsxs("div", {
						className: "thm_row",
						children: [
							jsx("span", { className: "thm_rowLabel", children: locale.weekdayLabel[row] ?? "" }),
							...grid.columns.map((column, columnIndex) => {
								const cell = column.cells[row];
								if (cell === null) return jsx("span", { className: "thm_cell", "aria-hidden": "true" }, "outside-" + columnIndex + "-" + row);
								return jsx("span", {
									className: "thm_cell",
									"data-day": cell.key,
									"data-level": String(cell.level),
									tabIndex: cell.key === tabbableKey ? 0 : -1,
									role: "img",
									"aria-label": interpolate(locale.cellTokens, { date: dateLabel(cell.key, locale), tokens: fmt(cell.tokens) }),
									style: { background: palette[cell.level] }
								}, cell.key);
							})
						]
					}, "row-" + row))
				]
			});
		});

		const MonthCalendar = react.memo(function MonthCalendar({ grid, locale, palette, tabbableKey }) {
			return jsxs("div", {
				className: "thm_monthCal",
				children: [
					jsx("div", {
						className: "thm_weekHead",
						children: locale.weekdayLabel.map((label, index) => jsx("span", { className: "thm_weekHeadCell", children: label }, "weekhead-" + index))
					}),
					...grid.weeks.map((week, weekIndex) => jsx("div", {
						className: "thm_week",
						children: week.map((cell, dayIndex) => {
							if (cell === null) return jsx("span", { className: "thm_day", "data-empty": "true" }, "empty-" + weekIndex + "-" + dayIndex);
							return jsxs("span", {
								className: "thm_day",
								"data-level": String(cell.level),
								"data-weekend": dayIndex >= 5 ? "true" : "false",
								"data-day": cell.key,
								tabIndex: cell.key === tabbableKey ? 0 : -1,
								role: "img",
								"aria-label": interpolate(locale.cellTokens, { date: dateLabel(cell.key, locale), tokens: fmt(cell.tokens) }),
								style: { background: palette[cell.level] },
								children: [
									jsx("span", { className: "thm_dayNum", children: String(cell.day) }),
									cell.tokens > 0 ? jsx("span", { className: "thm_dayTokens", children: fmtCompact(cell.tokens) }) : null
								]
							}, cell.key);
						})
					}, "week-" + weekIndex))
				]
			});
		});

		const Legend = react.memo(function Legend({ locale, palette }) {
			return jsxs("div", {
				className: "thm_legend",
				children: [
					locale.less,
					...palette.map((color, level) => jsx("span", { className: "thm_legendCell", style: { background: color }, title: locale.levelLegend[level] ?? "" }, "lvl-" + level)),
					locale.more
				]
			});
		});

		function RefreshGlyph({ spinning }) {
			return jsx("span", {
				className: "thm_refreshIcon",
				"data-spinning": spinning ? "true" : "false",
				"aria-hidden": "true",
				children: jsx("svg", {
					width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round",
					children: [
						jsx("path", { d: "M20 7v5h-5" }),
						jsx("path", { d: "M4.4 16.5A8.3 8.3 0 0 0 19.7 12" })
					]
				})
			});
		}

		function TideGlyph({ size = 18, className }) {
			return jsx("svg", {
				width: size, height: size, className, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true", focusable: "false",
				children: [
					jsx("path", { d: "M3 9.4c2.1-2 4.2-2 6.3 0s4.2 2 6.3 0 4.2-2 5.4-.6", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" }),
					jsx("path", { d: "M3 13.2c2.1-2 4.2-2 6.3 0s4.2 2 6.3 0 4.2-2 5.4-.6", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", opacity: ".62" }),
					jsx("path", { d: "M3 17c2.1-2 4.2-2 6.3 0s4.2 2 6.3 0 4.2-2 5.4-.6", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", opacity: ".32" })
				]
			});
		}

		function TideGuideArtwork({ size = 36, className } = {}) {
			const levels = [[1], [1, 2], [1, 2, 3, 4], [1, 2, 3], [1, 2]];
			const colors = COLOR_SCHEMES.blue;
			const cells = [];
			for (let column = 0; column < levels.length; column += 1) {
				for (let row = 0; row < levels[column].length; row += 1) {
					cells.push(jsx("rect", {
						x: 2.8 + column * 6.4, y: 28.6 - row * 6.4, width: 5.2, height: 5.2, rx: 1.35, fill: colors[levels[column][row]]
					}, "tide-" + column + "-" + row));
				}
			}
			return jsx("svg", { width: size, height: size, className, viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", focusable: "false", children: cells });
		}
		//#endregion

		//#region day tooltip
		const TIP_HIDE_DELAY = 160;
		const TIP_MARGIN = 12;
		const TIP_GAP = 6;

		/** Event-delegated hover/focus state and roving keyboard focus for both grids. */
		function useDayTooltip(details) {
			const [tip, setTip] = react.useState(null);
			const [focusKey, setFocusKey] = react.useState(null);
			const gridRef = react.useRef(null);
			const tipTimer = react.useRef(null);
			const activeKey = react.useRef(null);

			const clearTipTimer = react.useCallback(() => {
				if (tipTimer.current !== null) {
					window.clearTimeout(tipTimer.current);
					tipTimer.current = null;
				}
			}, []);

			const hideTipNow = react.useCallback(() => {
				clearTipTimer();
				activeKey.current = null;
				setTip(null);
			}, [clearTipTimer]);

			const hideTipSoon = react.useCallback(() => {
				clearTipTimer();
				tipTimer.current = window.setTimeout(() => {
					tipTimer.current = null;
					activeKey.current = null;
					setTip(null);
				}, TIP_HIDE_DELAY);
			}, [clearTipTimer]);

			react.useEffect(() => {
				window.addEventListener("scroll", hideTipNow, true);
				window.addEventListener("resize", hideTipNow);
				return () => {
					clearTipTimer();
					window.removeEventListener("scroll", hideTipNow, true);
					window.removeEventListener("resize", hideTipNow);
				};
			}, [clearTipTimer, hideTipNow]);

			const showTipFrom = react.useCallback((target) => {
				const element = target !== null && typeof target?.closest === "function" ? target.closest("[data-day]") : null;
				if (element === null || !gridRef.current?.contains(element)) return;
				const key = element.getAttribute("data-day");
				if (activeKey.current === key) {
					clearTipTimer();
					return;
				}
				const box = element.getBoundingClientRect();
				activeKey.current = key;
				setTip({ key, detail: details.get(key), rect: { left: box.left, top: box.top, width: box.width, height: box.height } });
			}, [details, clearTipTimer]);

			const onMouseOver = react.useCallback((event) => {
				clearTipTimer();
				showTipFrom(event.target);
			}, [clearTipTimer, showTipFrom]);

			const onFocus = react.useCallback((event) => {
				const key = event.target?.getAttribute?.("data-day");
				if (key === null || key === void 0) return;
				setFocusKey(key);
				showTipFrom(event.target);
			}, [showTipFrom]);

			const onBlur = react.useCallback((event) => {
				if (event.relatedTarget && gridRef.current?.contains(event.relatedTarget)) return;
				hideTipNow();
			}, [hideTipNow]);

			const onKeyDown = react.useCallback((event) => {
				if (event.key === "Escape") {
					hideTipNow();
					return;
				}
				const step = event.key === "ArrowLeft" ? -1
					: event.key === "ArrowRight" ? 1
						: event.key === "ArrowUp" ? -7
							: event.key === "ArrowDown" ? 7 : 0;
				if (step === 0) return;
				const key = event.target?.getAttribute?.("data-day");
				if (key === null || key === void 0) return;
				const date = new Date(key + "T00:00:00");
				if (Number.isNaN(date.getTime())) return;
				event.preventDefault();
				date.setDate(date.getDate() + step);
				const next = gridRef.current?.querySelector('[data-day="' + dayKey(date.getTime()) + '"]');
				if (next !== null && next !== void 0 && typeof next.focus === "function") next.focus();
			}, [hideTipNow]);

			const handlers = react.useMemo(() => ({ onMouseOver, onMouseLeave: hideTipSoon, onFocus, onBlur, onKeyDown }), [onMouseOver, hideTipSoon, onFocus, onBlur, onKeyDown]);
			return { tip, gridRef, focusKey, clearTipTimer, hideTipSoon, handlers };
		}

		function CellTooltip({ tip, dict, onEnter, onLeave }) {
			const tipRef = react.useRef(null);
			react.useLayoutEffect(() => {
				const panel = tipRef.current;
				if (panel === null || tip === null) return;
				const width = panel.offsetWidth;
				const height = panel.offsetHeight;
				if (width === 0 || height === 0) return;
				const anchor = tip.rect;
				const viewportWidth = window.innerWidth;
				const viewportHeight = window.innerHeight;
				const left = Math.min(Math.max(TIP_MARGIN, anchor.left + anchor.width / 2 - width / 2), Math.max(TIP_MARGIN, viewportWidth - width - TIP_MARGIN));
				let top = anchor.top - height - TIP_GAP;
				if (top < TIP_MARGIN) top = Math.min(anchor.top + anchor.height + TIP_GAP, viewportHeight - height - TIP_MARGIN);
				panel.style.left = Math.round(left) + "px";
				panel.style.top = Math.round(Math.max(TIP_MARGIN, top)) + "px";
				panel.style.visibility = "visible";
			});
			if (tip === null) return null;
			const detail = tip.detail;
			const total = Number(detail?.tokens) || 0;
			const activeMs = Math.max(0, Number(detail?.activeMs) || 0);
			const costCny = Math.max(0, Number(detail?.costCny) || 0);
			const rows = modelRows(detail);
			const breakdown = [
				[dict("tipInput"), detail?.inputTokens],
				[dict("tipOutput"), detail?.outputTokens],
				[dict("tipCacheRead"), detail?.cacheReadTokens],
				[dict("tipCacheWrite"), detail?.cacheWriteTokens]
			].filter((entry) => (Number(entry[1]) || 0) > 0);
			const extras = [];
			if (activeMs > 0) extras.push([dict("tipActiveTime"), fmtDuration(activeMs, dict)]);
			if (costCny > 0) extras.push([dict("tipCost"), fmtCost(costCny, dict)]);
			const panel = jsxs("div", {
				ref: tipRef,
				className: "thm_tip",
				role: "tooltip",
				style: { visibility: "hidden" },
				onMouseEnter: onEnter,
				onMouseLeave: onLeave,
				children: [
					jsx("div", { className: "thm_tipHead", children: dateFullLabel(tip.key) }),
					jsxs("div", {
						className: "thm_tipTotal",
						children: [
							jsx("span", { className: "thm_tipTotalValue", children: fmt(total) }),
							jsx("span", { className: "thm_tipUnit", children: "tokens" })
						]
					}),
					extras.length > 0 ? jsx("div", {
						className: "thm_tipExtra",
						children: extras.map(([label, value]) => jsxs("div", {
							className: "thm_tipRow",
							children: [jsx("span", { className: "thm_tipKey", children: label }), jsx("span", { className: "thm_tipVal", children: value })]
						}, label))
					}) : null,
					breakdown.length > 0 ? jsx("div", {
						className: "thm_tipBreak",
						children: breakdown.map(([label, value]) => jsxs("div", {
							className: "thm_tipRow",
							children: [jsx("span", { className: "thm_tipKey", children: label }), jsx("span", { className: "thm_tipVal", children: fmt(Number(value) || 0) })]
						}, label))
					}) : null,
					rows.length > 0 ? jsx("div", { className: "thm_tipRule", "aria-hidden": "true" }) : null,
					rows.length > 0 ? jsxs("div", {
						children: [
							jsx("div", { className: "thm_tipCaption", children: dict("tipByModel") }),
							jsx("div", {
								className: "thm_tipModels",
								key: "models-" + tip.key,
								children: rows.map((row) => jsxs("div", {
									className: "thm_tipModel",
									children: [
										jsx("span", { className: "thm_tipModelName", title: row.name, children: row.name }),
										jsx("span", { className: "thm_tipModelVal", children: fmtTokenCount(row.tokens, dict) })
									]
								}, row.name))
							})
						]
					}) : (total === 0 && activeMs === 0 && extras.length === 0 ? jsx("div", { className: "thm_tipEmpty", children: dict("tipEmpty") }) : null)
				]
			});
			return reactDom.createPortal(panel, document.body);
		}
		//#endregion

		//#region views
		function TideDashboard({ t, variant = "page" }) {
			const dict = dictOf(t);
			const locale = uiDict();
			const usage = useUsage();
			const config = react.useSyncExternalStore(configStore.subscribe, configStore.getSnapshot);
			const [year, setYear] = react.useState(() => new Date().getFullYear());
			const [view, setView] = react.useState(() => sanitizeView(configStore.getSnapshot().defaultView));
			const [monthCursor, setMonthCursor] = react.useState(() => monthKey(Date.now()));
			const dayInfo = usage.analysis;
			const now = dayInfo?.now ?? Date.now();
			const tooltip = useDayTooltip(dayInfo?.details ?? EMPTY_DETAILS);
			const palette = COLOR_SCHEMES[config.colorScheme] ?? COLOR_SCHEMES.green;
			const nowYear = new Date(now).getFullYear();
			const currentMonth = monthKey(now);
			const activeMonth = dayInfo === null
				? currentMonth
				: monthCursor < dayInfo.minMonth ? dayInfo.minMonth : monthCursor > currentMonth ? currentMonth : monthCursor;
			const rawGrid = react.useMemo(() => dayInfo === null ? null : buildGrid(dayInfo.tokensByDay, now, year), [dayInfo, now, year]);
			const yearGrid = react.useMemo(() => variant === "right" && rawGrid !== null ? compactYearGrid(rawGrid) ?? rawGrid : rawGrid, [rawGrid, variant]);
			const monthGrid = react.useMemo(() => dayInfo === null ? null : buildMonthGrid(dayInfo.tokensByDay, now, activeMonth), [dayInfo, now, activeMonth]);
			const activeGrid = view === "month" ? monthGrid : yearGrid;
			const tabbableKey = activeGrid === null
				? null
				: tooltip.focusKey !== null && gridHasCell(activeGrid, tooltip.focusKey) ? tooltip.focusKey : activeGrid.firstKey;
			const backDisabled = dayInfo === null || (view === "month" ? activeMonth <= dayInfo.minMonth : year <= dayInfo.minYear);
			const forwardDisabled = view === "month" ? activeMonth >= currentMonth : year >= nowYear;
			const stepBack = () => {
				if (view === "month") setMonthCursor(shiftMonthKey(activeMonth, -1));
				else setYear(year - 1);
			};
			const stepForward = () => {
				if (view === "month") setMonthCursor(shiftMonthKey(activeMonth, 1));
				else setYear(year + 1);
			};

			const header = jsxs("header", {
				className: "thm_mast",
				children: [
					jsxs("div", {
						className: "thm_brand",
						children: [
							jsx("span", { className: "thm_brandMark", children: jsx(TideGlyph, { size: variant === "right" ? 17 : 20 }) }),
							jsx("p", { className: "thm_brandSub", children: dict("brandSub") })
						]
					}),
					jsx("button", {
						type: "button",
						className: "thm_ghostBtn",
						disabled: usage.loading,
						title: dict("refresh"),
						"aria-label": dict("refresh"),
						onClick: () => { void refreshUsage(); },
						children: [jsx(RefreshGlyph, { spinning: usage.loading }), jsx("span", { children: dict("refresh") })]
					})
				]
			});

			const content = [];
			if (dayInfo === null) {
				content.push(usage.status === "error"
					? jsxs("div", {
						className: "thm_notice", "data-error": "true", role: "alert",
						children: [
							jsx("span", { children: dict("error") }),
							jsx("button", { type: "button", className: "thm_ghostBtn", onClick: () => { void refreshUsage(); }, children: dict("retry") })
						]
					}, "error")
					: jsx("div", { className: "thm_notice", role: "status", children: dict("loading") }, "loading"));
			} else {
				if (usage.error !== null) content.push(jsx("div", { className: "thm_notice", role: "status", children: dict("refreshFailed") }, "stale"));
				if (dayInfo.activeDays === 0) content.push(jsx("div", { className: "thm_notice", role: "status", children: dict("noUsageYet") }, "empty"));
				const average = dayInfo.activeDays > 0 ? Math.round(dayInfo.totalTokens / dayInfo.activeDays) : 0;
				const stats = [
					{ key: "spend", label: dict("equivalentSpend"), value: fmtCostCompact(dayInfo.totalCostCny, dict), title: fmtCost(dayInfo.totalCostCny, dict) + " · " + dict("equivalentSpendHint"), accent: true },
					{ key: "tokens", label: dict("totalTokensLabel"), value: fmtTokenCount(dayInfo.totalTokens, dict), title: fmt(dayInfo.totalTokens) + " tokens", accent: false },
					{ key: "average", label: dict("dailyAverage"), value: fmtTokenCount(average, dict), title: fmt(average), accent: false },
					{ key: "time", label: dict("activeTime"), value: fmtDuration(dayInfo.totalActiveMs, dict), title: dict("activeTimeHint"), accent: false }
				];
				content.push(jsx("section", {
					className: "thm_statGrid",
					"aria-label": dict("title"),
					children: stats.map((stat) => jsxs("div", {
						className: "thm_statCard",
						"data-accent": stat.accent ? "true" : "false",
						title: stat.title,
						children: [
							jsx("span", { className: "thm_statLabel", children: stat.label }),
							jsx("span", { className: "thm_statValue", children: stat.value })
						]
					}, stat.key))
				}, "stats"));

				const surface = jsxs("section", {
					className: "thm_surface",
					"aria-label": dict("heatmapTitle"),
					children: [
						jsxs("div", {
							className: "thm_surfaceHead",
							children: [
								jsx("h2", { className: "thm_sectionTitle", children: dict("heatmapTitle") }),
								jsxs("div", {
									className: "thm_toolbar",
									children: [
										jsxs("span", {
											className: "thm_nav",
											children: [
												jsx("button", {
													type: "button", className: "thm_navBtn", disabled: backDisabled, onClick: stepBack,
													"aria-label": dict(view === "month" ? "prevMonth" : "prevYear"), children: "\u2039"
												}),
												view === "month"
													? jsx("span", { className: "thm_navLabel", "data-month": "true", children: monthLabelFull(activeMonth, locale) })
													: jsx("span", { className: "thm_navLabel", children: String(year) }),
												jsx("button", {
													type: "button", className: "thm_navBtn", disabled: forwardDisabled, onClick: stepForward,
													"aria-label": dict(view === "month" ? "nextMonth" : "nextYear"), children: "\u203a"
												})
											]
										}),
										jsx("span", {
											className: "thm_viewSwitch",
											role: "group",
											"aria-label": dict("viewLabel"),
											children: VIEW_MODES.map((mode) => jsx("button", {
												type: "button",
												className: "thm_viewBtn",
												"data-active": view === mode ? "true" : "false",
												"aria-pressed": view === mode,
												onClick: () => setView(mode),
												children: dict(mode === "month" ? "viewMonth" : "viewYear")
											}, mode))
										})
									]
								})
							]
						}),
						jsx("div", {
							className: "thm_gridWrap",
							ref: tooltip.gridRef,
							...tooltip.handlers,
							children: view === "month"
								? jsx(MonthCalendar, { grid: monthGrid, locale, palette, tabbableKey })
								: jsx(YearGrid, { grid: yearGrid, locale, palette, pitch: variant === "right" ? 12 : 15, tabbableKey })
						}),
						jsx(Legend, { locale, palette })
					]
				}, "heatmap");
				content.push(surface);

				const peak = dayInfo.peakDay;
				const model = dayInfo.topModel;
				const insights = [
					{ key: "peak", label: dict("peakDay"), value: peak ? dateFullLabel(peak.date, locale) : dict("noRecords") },
					{ key: "activeDays", label: dict("activeDaysLabel"), value: String(dayInfo.activeDays) },
					{ key: "model", label: dict("topModel"), value: model ? shortModelName(model.name) : dict("noRecords") }
				];
				content.push(jsx("section", {
					className: "thm_insights",
					"aria-label": dict("title"),
					children: insights.map((item) => jsxs("div", {
						className: "thm_insight",
						children: [
							jsx("span", { className: "thm_insightLabel", children: item.label }),
							jsx("span", { className: "thm_insightValue", title: item.value, children: item.value })
						]
					}, item.key))
				}, "insights"));
			}

			return jsxs("div", {
				className: "thm_dash",
				"data-variant": variant,
				"data-token-tide": variant,
				children: [
					jsxs("div", { className: "thm_inner", children: [header, ...content] }),
					tooltip.tip !== null ? jsx(CellTooltip, { tip: tooltip.tip, dict, onEnter: tooltip.clearTipTimer, onLeave: tooltip.hideTipSoon }) : null
				]
			});
		}

		function TideMainPage({ t }) { return jsx(TideDashboard, { t, variant: "page" }); }
		function TideSessionTab({ t }) { return jsx(TideDashboard, { t, variant: "tab" }); }
		function TideRightbarTab({ t }) { return jsx(TideDashboard, { t, variant: "right" }); }

		function HeroTide({ session }) {
			const usage = useUsage();
			const config = react.useSyncExternalStore(configStore.subscribe, configStore.getSnapshot);
			if (!heroBlankOf(session) || config.showOnHome !== true) return null;
			const grid = usage.analysis?.rollingGrid ?? null;
			if (grid === null) return null;
			const palette = COLOR_SCHEMES[config.colorScheme] ?? COLOR_SCHEMES.green;
			const locale = uiDict();
			return jsx("div", {
				className: "thm_dock",
				style: { order: 99 },
				"data-token-tide": "hero",
				children: jsx(RollingYearBackdrop, { grid, palette, locale })
			});
		}

		const LANGUAGE_LABEL_KEYS = { auto: "settingsLanguageAuto", zh: "settingsLanguageZh", en: "settingsLanguageEn" };
		const SCHEME_LABEL_KEYS = {
			green: "settingsGreen",
			blue: "settingsBlue",
			orange: "settingsOrange",
			red: "settingsRed",
			purple: "settingsPurple",
			teal: "settingsTeal"
		};

		function TokenTideSettings({ t }) {
			const dict = dictOf(t);
			const config = react.useSyncExternalStore(configStore.subscribe, configStore.getSnapshot);
			const [pending, setPending] = react.useState({});
			const [saving, setSaving] = react.useState(false);
			const [saveFailed, setSaveFailed] = react.useState(false);
			const merged = { ...config, ...pending };
			const canEdit = config.status === "ready" && !saving;
			const commit = async (patch) => {
				setPending((current) => ({ ...current, ...patch }));
				setSaving(true);
				setSaveFailed(false);
				try {
					await configStore.set(patch);
				} catch {
					setSaveFailed(true);
				} finally {
					setPending({});
					setSaving(false);
				}
			};
			const toggle = (field) => {
				if (!canEdit) return;
				void commit({ [field]: !Boolean(merged[field]) });
			};
			const choose = (field, value) => {
				if (!canEdit || merged[field] === value) return;
				void commit({ [field]: value });
			};
			const toggles = [
				{ field: "showOnHome", label: "settingsHomeLabel" },
				{ field: "showInLeftSidebar", label: "settingsLeftLabel" },
				{ field: "showInRightSidebar", label: "settingsRightLabel" }
			];
			return jsxs("div", {
				className: "thm_settings",
				"data-token-tide": "settings",
				children: [
					jsxs("header", {
						className: "thm_settingsHead",
						children: [
							jsx("span", { className: "thm_brandMark", children: jsx(TideGlyph, { size: 20 }) }),
							jsx("h1", { className: "thm_settingsTitle", children: dict("sectionLabel") })
						]
					}),
					config.status === "unavailable" ? jsx("p", { className: "thm_settingsNote", role: "status", children: dict("settingsUnavailable") }) : null,
					jsxs("section", {
						className: "thm_setCard",
						"aria-labelledby": "thm-language-title",
						children: [
							jsxs("div", {
								className: "thm_setCardHead",
								children: [
									jsx("h2", { className: "thm_setCardTitle", id: "thm-language-title", children: dict("settingsLanguageTitle") }),
									jsx("p", { className: "thm_setCardHint", children: dict("settingsLanguageHint") })
								]
							}),
							jsx("div", {
								className: "thm_choiceBtns",
								role: "group",
								"aria-label": dict("settingsLanguageTitle"),
								"data-language-group": "true",
								children: LANGUAGE_MODES.map((mode) => jsx("button", {
									type: "button",
									className: "thm_choiceBtn",
									"data-language": mode,
									"data-active": merged.language === mode ? "true" : "false",
									"aria-pressed": merged.language === mode,
									disabled: !canEdit,
									onClick: () => choose("language", mode),
									children: dict(LANGUAGE_LABEL_KEYS[mode])
								}, mode))
							})
						]
					}, "language"),
					jsxs("section", {
						className: "thm_setCard",
						"aria-labelledby": "thm-visibility-title",
						children: [
							jsx("div", {
								className: "thm_setCardHead",
								children: jsx("h2", { className: "thm_setCardTitle", id: "thm-visibility-title", children: dict("settingsVisibilityTitle") })
							}),
							jsx("div", {
								className: "thm_toggleList",
								children: toggles.map((item) => jsxs("div", {
									className: "thm_toggleRow",
									children: [
										jsx("span", { className: "thm_toggleLabel", children: dict(item.label) }),
										jsx("button", {
											type: "button",
											className: "thm_switch",
											role: "switch",
											"aria-checked": Boolean(merged[item.field]),
											"aria-label": dict(item.label),
											"data-field": item.field,
											disabled: !canEdit,
											onClick: () => toggle(item.field)
										})
									]
								}, item.field))
							}),
							jsx("p", { className: "thm_settingsNote", children: dict("settingsSessionTabNote") })
						]
					}, "visibility"),
					jsxs("section", {
						className: "thm_setCard",
						"aria-labelledby": "thm-appearance-title",
						children: [
							jsx("div", {
								className: "thm_setCardHead",
								children: jsx("h2", { className: "thm_setCardTitle", id: "thm-appearance-title", children: dict("settingsAppearanceTitle") })
							}),
							jsxs("div", {
								className: "thm_setGroup",
								children: [
									jsx("span", { className: "thm_setGroupLabel", children: dict("settingsScheme") }),
									jsx("div", {
										className: "thm_paletteGrid",
										role: "group",
										"aria-label": dict("settingsScheme"),
										children: Object.keys(COLOR_SCHEMES).map((name) => jsxs("button", {
											type: "button",
											className: "thm_paletteBtn",
											"data-scheme": name,
											"data-active": merged.colorScheme === name ? "true" : "false",
											"aria-pressed": merged.colorScheme === name,
											disabled: !canEdit,
											onClick: () => choose("colorScheme", name),
											children: [
												jsx("span", {
													className: "thm_paletteCells",
													"aria-hidden": "true",
													children: COLOR_SCHEMES[name].slice(1).map((color, index) => jsx("span", { className: "thm_paletteCell", style: { background: color } }, "cell-" + index))
												}),
												jsx("span", { className: "thm_paletteLabel", children: dict(SCHEME_LABEL_KEYS[name]) })
											]
										}, name))
									})
								]
							}),
							jsx("div", {
								className: "thm_setGroup",
								children: jsxs("div", {
									className: "thm_choiceRow",
									children: [
										jsx("span", { className: "thm_setGroupLabel", children: dict("settingsDefaultView") }),
										jsx("div", {
											className: "thm_choiceBtns",
											role: "group",
											"aria-label": dict("settingsDefaultView"),
											children: VIEW_MODES.map((mode) => jsx("button", {
												type: "button",
												className: "thm_choiceBtn",
												"data-view": mode,
												"data-active": merged.defaultView === mode ? "true" : "false",
												"aria-pressed": merged.defaultView === mode,
												disabled: !canEdit,
												onClick: () => choose("defaultView", mode),
												children: dict(mode === "month" ? "viewMonth" : "viewYear")
											}, mode))
										})
									]
								})
							})
						]
					}, "appearance"),
					saveFailed ? jsx("p", { className: "thm_settingsError", role: "alert", children: dict("settingsSaveFailed") }) : null
				]
			});
		}
		//#endregion

		//#region plugin body
		const SETTINGS_NS = "token-tide";
		const PANEL_ID = "token-tide";
		const RIGHT_KIND = "token-tide";
		const RIGHT_TAB_ID = "@yuanarcsin/dsh-token-tide/rightbar";
		const inject = ["slots", "locale", "configForms", "sidebarRight", "sidebarRightTabs"];

		function disposeAll(list) {
			while (list.length > 0) {
				const dispose = list.pop();
				try { if (typeof dispose === "function") dispose(); } catch { /* already disposed */ }
			}
		}

		function apply(ctx) {
			ctx.effect(() => installStyles(), "token-tide: styles");
			const scope = ctx.configForms.get(SETTINGS_NS);
			configStore = createConfigStore(scope);

			// Keep both locale keys mapped to the effective language so tabs and
			// widgets update when either the plugin choice or DSH's locale changes.
			ctx.effect(() => {
				let dictionaryDisposer = null;
				let appliedLanguage = null;
				let stopped = false;
				const readRuntimeLanguage = () => {
					try {
						const snapshot = typeof ctx.locale.getLocale === "function" ? ctx.locale.getLocale() : ctx.locale.getSnapshot?.();
						if (snapshot !== null && snapshot !== void 0 && typeof snapshot.active === "string" && snapshot.active.length > 0) {
							return snapshot.active.toLowerCase().startsWith("zh") ? "zh" : "en";
						}
					} catch { /* fall back to browser */ }
					return browserLanguage();
				};
				const syncDictionaries = () => {
					if (stopped) return;
					runtimeLanguage = readRuntimeLanguage();
					const preferred = configStore.getSnapshot().language;
					const effective = preferred === "zh" || preferred === "en" ? preferred : runtimeLanguage;
					if (effective === appliedLanguage) return;
					const previous = dictionaryDisposer;
					dictionaryDisposer = null;
					appliedLanguage = effective;
					if (typeof previous === "function") {
						try { previous(); } catch { /* already released */ }
					}
					const mapped = effective === "zh" ? { zh, en: zh } : { zh: en, en };
					dictionaryDisposer = ctx.locale.register(NS, mapped);
				};
				const offConfig = configStore.subscribe(syncDictionaries);
				const offLocale = typeof ctx.locale.subscribe === "function" ? ctx.locale.subscribe(syncDictionaries) : () => {};
				syncDictionaries();
				return () => {
					stopped = true;
					try { offConfig(); } catch { /* detached */ }
					try { offLocale(); } catch { /* detached */ }
					if (typeof dictionaryDisposer === "function") {
						try { dictionaryDisposer(); } catch { /* released */ }
					}
					dictionaryDisposer = null;
					appliedLanguage = null;
					runtimeLanguage = null;
				};
			}, "token-tide: dictionaries");
			const t = ctx.locale.bind(NS);

			ctx.effect(() => ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
				name: "conversation.input.dock", id: PANEL_ID, order: 10, locale: NS
			}, HeroTide)), "token-tide: hero seat");
			ctx.effect(() => ctx.slots.inject("conversation.view", () => ctx.slots.register({
				name: "conversation.view", id: PANEL_ID, order: 15, label: () => t("navTab"), locale: NS
			}, TideSessionTab)), "token-tide: session tab");
			ctx.effect(() => ctx.slots.inject("settings.section", () => ctx.slots.register({
				name: "settings.section", id: PANEL_ID, order: 60, label: () => t("sectionLabel"), locale: NS,
				inject: () => ({ t, surface: "section" })
			}, TokenTideSettings)), "token-tide: settings section");
			ctx.effect(() => ctx.slots.inject("settings.section.icon", () => ctx.slots.register({
				name: "settings.section.icon", id: PANEL_ID, locale: NS
			}, TideGlyph)), "token-tide: settings icon");

			let leftSidebarRegistered = false;
			let leftSidebarDisposers = [];
			const registerLeftSidebar = () => {
				try {
					leftSidebarDisposers.push(ctx.effect(() => ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
						name: "sidebar.panellist", id: PANEL_ID, order: 2, label: () => t("navPanel"), locale: NS
					}, TideGlyph)), "token-tide: left sidebar row"));
					leftSidebarDisposers.push(ctx.effect(() => ctx.slots.inject("main", () => ctx.slots.register({
						name: "main", key: PANEL_ID, locale: NS
					}, TideMainPage)), "token-tide: left main page"));
					leftSidebarRegistered = true;
				} catch (error) {
					console.warn("token-tide: left sidebar registration failed", error);
					disposeAll(leftSidebarDisposers);
					leftSidebarRegistered = false;
				}
			};
			const syncLeftSidebar = (enabled) => {
				if (enabled === true && !leftSidebarRegistered) registerLeftSidebar();
				else if (enabled !== true && leftSidebarRegistered) {
					disposeAll(leftSidebarDisposers);
					leftSidebarRegistered = false;
				}
			};

			let rightbarRegistered = false;
			let rightbarSlotDisposers = [];
			let rightbarUnregister = null;
			const closeOpenRightbarTabs = () => {
				try {
					const api = ctx.sidebarRight;
					for (const tab of api?.openTabs?.getSnapshot?.() ?? []) {
						if (tab.kind === RIGHT_KIND && typeof api.closeIn === "function") api.closeIn(tab.sessionId, tab.tabId);
					}
				} catch (error) {
					console.warn("token-tide: closing right sidebar tabs failed", error);
				}
			};
			const disposeRightbar = () => {
				disposeAll(rightbarSlotDisposers);
				if (typeof rightbarUnregister === "function") {
					try { rightbarUnregister(); } catch { /* already disposed */ }
				}
				rightbarUnregister = null;
				rightbarRegistered = false;
			};
			const registerRightbar = () => {
				try {
					rightbarUnregister = ctx.effect(() => ctx.sidebarRightTabs.register({
						id: RIGHT_TAB_ID,
						kind: RIGHT_KIND,
						priority: "extension",
						title: () => t("navTab"),
						guide: [{
							id: "token-tide",
							order: 200,
							title: () => t("navTab"),
							description: () => t("rightbarGuide"),
							icon: TideGuideArtwork
						}]
					}), "token-tide: right sidebar tab type");
					rightbarSlotDisposers.push(ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
						name: "sidebar.right.pane.tab", key: RIGHT_TAB_ID, locale: NS
					}, TideRightbarTab)), "token-tide: right sidebar tab body"));
					rightbarRegistered = true;
				} catch (error) {
					console.warn("token-tide: right sidebar registration failed", error);
					disposeRightbar();
				}
			};
			const syncRightSidebar = (enabled) => {
				if (enabled === true && !rightbarRegistered) registerRightbar();
				else if (enabled !== true) {
					closeOpenRightbarTabs();
					if (rightbarRegistered) disposeRightbar();
				}
			};

			// HMR disposes this plugin's effects while the right-sidebar registry
			// outlives it; every registration stays inside ctx.effect and open
			// tide tabs are closed in the same teardown.
			ctx.effect(() => () => {
				closeOpenRightbarTabs();
				rightbarSlotDisposers = [];
				rightbarUnregister = null;
				rightbarRegistered = false;
			}, "token-tide: right sidebar lifecycle");

			const syncPlacements = () => {
				const snapshot = configStore.getSnapshot();
				syncLeftSidebar(snapshot.showInLeftSidebar);
				syncRightSidebar(snapshot.showInRightSidebar);
			};
			syncPlacements();
			ctx.effect(() => configStore.subscribe(syncPlacements), "token-tide: placement switches");
		}
		//#endregion

		exports.apply = apply;
		exports.inject = inject;
		exports.TideDashboard = TideDashboard;
		exports.HeroTide = HeroTide;
		exports.TokenTideSettings = TokenTideSettings;
		exports.CellTooltip = CellTooltip;
		exports.compactYearGrid = compactYearGrid;
		exports.buildGrid = buildGrid;
		exports.buildMonthGrid = buildMonthGrid;
		exports.buildDayDetails = buildDayDetails;
		exports.modelRows = modelRows;
		exports.levelOf = levelOf;
		exports.monthLabelFull = monthLabelFull;
		exports.dateLabel = dateLabel;
		exports.dateFullLabel = dateFullLabel;
		exports.shiftMonthKey = shiftMonthKey;
		exports.CNY_PER_USD = CNY_PER_USD;
		exports.fmtCost = fmtCost;
		exports.fmtCostCompact = fmtCostCompact;
		exports.fmtDuration = fmtDuration;
		exports.fmtCompact = fmtCompact;
		exports.fmtTokenCount = fmtTokenCount;
		exports.latestUsageMonth = latestUsageMonth;
		exports.buildRollingYearGrid = buildRollingYearGrid;
		exports.shortModelName = shortModelName;
		exports.RollingYearBackdrop = RollingYearBackdrop;
		exports.COLOR_SCHEMES = COLOR_SCHEMES;
		exports.createConfigStore = createConfigStore;
		exports.sanitizeLanguage = sanitizeLanguage;
		return module.exports;
	}
});
