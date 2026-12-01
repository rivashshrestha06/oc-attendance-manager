import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import {
  GripVertical,
  Save,
  RotateCcw,
  FileText,
  Type,
  Layout,
} from "lucide-react";

const defaultSettings = {
  postOrder: [
    "Campus Director",
    "Deputy Campus Director",
    "Events & Operations Manager",
    "Logistics Coordinator",
    "Judge & Mentor Coordinator",
    "Teams Coordinator",
    "Sponsorship & Partnership Manager",
    "Graphics Designer",
    "EMCEE",
    "Photographer",
    "Videographer & Editor",
    "Content Creator",
  ],
  typography: {
    titleSize: 20,
    headingSize: 16,
    bodySize: 12,
    tableSize: 8,
    footerSize: 8,

    titleWeight: "Figtree-ExtraBold",
    headingWeight: "Figtree-Bold",
    bodyWeight: "Figtree-Regular",
    tableHeaderWeight: "Figtree-Bold",
    tableBodyWeight: "Figtree-Regular",
    footerWeight: "Figtree-Regular",

    titleAlignment: "center",
    detailsAlignment: "left",
    headingAlignment: "left",
    tableHeaderAlignment: "center",
    tableBodyAlignment: "left",
    footerAlignment: "center",
  },
  layout: {
    orientation: "portrait",
    includeComments: true,
    includeGuests: true,
  },
};

function PDFReportSettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchSettings() {
      const { data, error } = await supabase
        .from("pdf_report_settings")
        .select("settings")
        .eq("id", "default")
        .single();

      if (error) {
        setError(error.message);
      } else if (data?.settings) {
        setSettings({
          ...defaultSettings,
          ...data.settings,
          typography: {
            ...defaultSettings.typography,
            ...data.settings.typography,
          },
          layout: {
            ...defaultSettings.layout,
            ...data.settings.layout,
          },
        });
      }

      setLoading(false);
    }

    fetchSettings();
  }, []);

  function updateTypography(key, value) {
    setSettings((previous) => ({
      ...previous,
      typography: {
        ...previous.typography,
        [key]: value,
      },
    }));
  }

  function updateLayout(key, value) {
    setSettings((previous) => ({
      ...previous,
      layout: {
        ...previous.layout,
        [key]: value,
      },
    }));
  }

  function movePost(index, direction) {
    setSettings((previous) => {
      const updatedOrder = [...previous.postOrder];
      const targetIndex = index + direction;

      if (targetIndex < 0 || targetIndex >= updatedOrder.length) {
        return previous;
      }

      [updatedOrder[index], updatedOrder[targetIndex]] = [
        updatedOrder[targetIndex],
        updatedOrder[index],
      ];

      return {
        ...previous,
        postOrder: updatedOrder,
      };
    });
  }

  async function saveSettings() {
    setSaving(true);
    setMessage("");
    setError("");

    const { error } = await supabase.from("pdf_report_settings").upsert({
      id: "default",
      settings,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      setError(error.message);
    } else {
      setMessage("PDF report settings saved successfully.");
    }

    setSaving(false);
  }

  function resetSettings() {
    const confirmed = window.confirm(
      "Reset all PDF report settings to their defaults?",
    );

    if (!confirmed) return;

    setSettings(defaultSettings);
    setMessage("");
    setError("");
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted">
        Loading PDF settings...
      </div>
    );
  }

  return (
    <div className="mt-10 space-y-8">
      <section className="flex flex-col gap-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky">
          Workspace · Configuration
        </p>

        <h1 className="type-display">
          PDF Report <span className="text-heritage">Settings</span>
        </h1>

        <p className="type-body max-w-lg text-muted">
          Customize the attendance report hierarchy, typography and layout.
        </p>
      </section>

      {error && (
        <div className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-green-400/20 bg-green-400/10 px-4 py-3 text-sm text-green-300">
          {message}
        </div>
      )}

      {/* Post Hierarchy */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-heritage/10 p-3 text-heritage">
            <FileText size={20} />
          </div>

          <div>
            <h2 className="type-section">Post Hierarchy</h2>
            <p className="type-caption mt-1 text-muted">
              Set the order in which OC members appear in reports.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {settings.postOrder.map((post, index) => (
            <div
              key={post}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3"
            >
              <GripVertical size={17} className="text-muted" />

              <span className="w-6 text-xs text-muted">{index + 1}.</span>

              <span className="flex-1 text-sm font-medium text-gallery">
                {post}
              </span>

              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => movePost(index, -1)}
                  disabled={index === 0}
                  className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-white/10 disabled:opacity-30"
                >
                  ↑
                </button>

                <button
                  type="button"
                  onClick={() => movePost(index, 1)}
                  disabled={index === settings.postOrder.length - 1}
                  className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-white/10 disabled:opacity-30"
                >
                  ↓
                </button>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-muted">
          Use the arrows to move designations up or down. Members with the same
          designation will be sorted alphabetically.
        </p>
      </section>

      {/* Typography */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-heritage/10 p-3 text-heritage">
            <Type size={20} />
          </div>

          <div>
            <h2 className="type-section">Typography</h2>
            <p className="type-caption mt-1 text-muted">
              Control the fonts and sizes used in your reports.
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <h3 className="mb-4 text-sm font-semibold text-gallery">
              Font Weight
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["titleWeight", "Report Title"],
                ["headingWeight", "Section Headings"],
                ["bodyWeight", "Event Details"],
                ["tableHeaderWeight", "Table Headings"],
                ["tableBodyWeight", "Table Content"],
                ["footerWeight", "Footer"],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="mb-2 block text-sm text-muted">
                    {label}
                  </label>

                  <select
                    value={settings.typography[key]}
                    onChange={(e) => updateTypography(key, e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#1C2635] px-4 py-3 text-sm text-gallery outline-none focus:border-heritage/60"
                  >
                    <option value="Figtree-Regular">Regular</option>
                    <option value="Figtree-Medium">Medium</option>
                    <option value="Figtree-SemiBold">SemiBold</option>
                    <option value="Figtree-Bold">Bold</option>
                    <option value="Figtree-ExtraBold">ExtraBold</option>
                    <option value="Figtree-Black">Black</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2">
            <h3 className="mb-4 text-sm font-semibold text-gallery">
              Text Alignment
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["titleAlignment", "Report Title"],
                ["detailsAlignment", "Event Details"],
                ["headingAlignment", "Section Headings"],
                ["tableHeaderAlignment", "Table Headings"],
                ["tableBodyAlignment", "Table Content"],
                ["footerAlignment", "Footer"],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="mb-2 block text-sm text-muted">
                    {label}
                  </label>

                  <select
                    value={settings.typography[key]}
                    onChange={(e) => updateTypography(key, e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#1C2635] px-4 py-3 text-sm text-gallery outline-none focus:border-heritage/60"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          {[
            ["titleSize", "Report Title Size"],
            ["headingSize", "Section Heading Size"],
            ["bodySize", "Body Text Size"],
            ["tableSize", "Table Text Size"],
            ["footerSize", "Footer Text Size"],
          ].map(([key, label]) => (
            <div key={key}>
              <label className="mb-2 flex justify-between text-sm text-muted">
                {label}
                <span className="text-gallery">
                  {settings.typography[key]} pt
                </span>
              </label>

              <input
                type="range"
                min="6"
                max="30"
                step="1"
                value={settings.typography[key]}
                onChange={(e) => updateTypography(key, Number(e.target.value))}
                className="w-full accent-pink-500"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Layout */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-heritage/10 p-3 text-heritage">
            <Layout size={20} />
          </div>

          <div>
            <h2 className="type-section">Report Layout</h2>
            <p className="type-caption mt-1 text-muted">
              Configure the PDF page and included information.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-muted">
              Page Orientation
            </label>

            <select
              value={settings.layout.orientation}
              onChange={(e) => updateLayout("orientation", e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#1C2635] px-4 py-3 text-sm text-gallery outline-none focus:border-heritage/60"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>

          <label className="flex items-center gap-3 text-sm text-gallery">
            <input
              type="checkbox"
              checked={settings.layout.includeComments}
              onChange={(e) =>
                updateLayout("includeComments", e.target.checked)
              }
              className="h-4 w-4 accent-pink-500"
            />
            Include attendance comments
          </label>

          <label className="flex items-center gap-3 text-sm text-gallery">
            <input
              type="checkbox"
              checked={settings.layout.includeGuests}
              onChange={(e) => updateLayout("includeGuests", e.target.checked)}
              className="h-4 w-4 accent-pink-500"
            />
            Include external guests
          </label>
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={resetSettings}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-white"
        >
          <RotateCcw size={16} />
          Reset Defaults
        </button>

        <button
          type="button"
          onClick={saveSettings}
          disabled={saving}
          className="glass-button justify-center disabled:opacity-50"
        >
          <Save size={16} />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </div>
  );
}

export default PDFReportSettings;
