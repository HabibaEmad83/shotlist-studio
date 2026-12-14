/* Shot list studio: read a shot list, check it, see its rhythm, get prompts.
   No dependencies. Runs in the browser, and the pure functions run under node
   for the tests. */

(function (root) {
  "use strict";

  var REQUIRED = [
    "shot", "duration_s", "subject_action", "camera_angle",
    "camera_height", "lens", "lighting", "movement", "must_keep", "acceptance"
  ];

  var TRUTHY = ["yes", "y", "true", "1"];
  var FALSY = ["no", "n", "false", "0"];
  var PREPOSITIONS = ["at ", "above", "below", "from ", "on ", "in ", "inside", "under", "behind", "over "];

  function parseCsv(text) {
    var rows = [], row = [], field = "", inQuotes = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else { inQuotes = false; }
        } else {
          field += c;
        }
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ",") {
        row.push(field); field = "";
      } else if (c === "\n") {
        row.push(field); rows.push(row); row = []; field = "";
      } else if (c !== "\r") {
        field += c;
      }
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) {
      return r.some(function (v) { return v.trim() !== ""; });
    });
  }

  function toObjects(rows) {
    if (!rows.length) { return { header: [], shots: [] }; }
    var header = rows[0].map(function (h) { return h.trim(); });
    var shots = rows.slice(1).map(function (cells) {
      var object = {};
      header.forEach(function (key, index) { object[key] = (cells[index] || "").trim(); });
      return object;
    });
    return { header: header, shots: shots };
  }

  function validate(header, shots) {
    var problems = [];
    REQUIRED.forEach(function (column) {
      if (header.indexOf(column) === -1) { problems.push("missing column: " + column); }
    });
    if (!shots.length) { problems.push("no shot rows"); }
    var seen = {};
    shots.forEach(function (row, index) {
      var line = index + 2;
      var shot = row.shot || "";
      if (!shot) { problems.push("line " + line + ": empty shot number"); }
      else if (seen[shot]) { problems.push("line " + line + ": duplicate shot number " + shot); }
      seen[shot] = true;
      var duration = Number(row.duration_s);
      if (!isFinite(duration) || duration <= 0) {
        problems.push("line " + line + ": duration_s must be a positive number, got \"" + row.duration_s + "\"");
      }
      ["subject_action", "camera_angle", "camera_height", "acceptance"].forEach(function (column) {
        if (!(row[column] || "").trim()) { problems.push("line " + line + ": " + column + " is empty"); }
      });
      var flag = (row.must_keep || "").toLowerCase();
      if (flag && TRUTHY.indexOf(flag) === -1 && FALSY.indexOf(flag) === -1) {
        problems.push("line " + line + ": must_keep should be yes or no, got \"" + row.must_keep + "\"");
      }
    });
    return problems;
  }

  function median(values) {
    var sorted = values.slice().sort(function (a, b) { return a - b; });
    var middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function stats(shots) {
    var durations = shots.map(function (row) { return Number(row.duration_s); })
      .filter(function (value) { return isFinite(value); });
    if (!durations.length) { return null; }
    var total = durations.reduce(function (sum, value) { return sum + value; }, 0);
    var shortest = Math.min.apply(null, durations);
    var longest = Math.max.apply(null, durations);
    return {
      shots: durations.length,
      total: total,
      mean: total / durations.length,
      median: median(durations),
      shortest: shortest,
      longest: longest,
      holds: shots.filter(function (row) { return Number(row.duration_s) >= 1.5; })
        .map(function (row) { return row.shot; }),
      fast: shots.filter(function (row) { return Number(row.duration_s) < 0.6; })
        .map(function (row) { return row.shot; }),
      mustKeep: shots.filter(function (row) {
        return TRUTHY.indexOf((row.must_keep || "").toLowerCase()) !== -1;
      }).map(function (row) { return row.shot; })
    };
  }

  function heightPhrase(value) {
    var low = (value || "").toLowerCase();
    var prefixed = PREPOSITIONS.some(function (prefix) { return low.indexOf(prefix) === 0; });
    return prefixed ? value : "at " + value;
  }

  function field(row, key, fallback) {
    var value = (row[key] || "").trim();
    return value || fallback;
  }

  function stillPrompt(row) {
    return [
      field(row, "camera_angle", "eye level, front"),
      field(row, "subject_action", "the subject, holding still"),
      heightPhrase(field(row, "camera_height", "natural height")),
      field(row, "lens", "tight framing, background soft"),
      field(row, "lighting", "one warm source from the side"),
      "the room still visible at the edges, photographic, no text added, 16:9."
    ].join(", ");
  }

  function videoPrompt(row) {
    var action = field(row, "subject_action", "the subject, holding still");
    action = action.charAt(0).toUpperCase() + action.slice(1);
    var slot = Number(row.duration_s);
    var target = (isFinite(slot) ? slot + 0.3 : 1).toFixed(1);
    return "Animate this frame. " + action + ". Movement: " +
      field(row, "movement", "camera locked off") +
      ". Light: unchanged from the still. The brand element stays exactly as in the approved frame: shape, print, position. Duration: " +
      target + "s (slot " + (isFinite(slot) ? slot.toFixed(2) : "?") + "s, trim the rest). No cuts. No new subjects.\n" +
      "Negative: extra fingers, invented text, morphing, camera cut, change of subject.";
  }

  function load(text) {
    var parsed = toObjects(parseCsv(text));
    return {
      header: parsed.header,
      shots: parsed.shots,
      problems: validate(parsed.header, parsed.shots),
      stats: stats(parsed.shots)
    };
  }

  var api = {
    parseCsv: parseCsv,
    toObjects: toObjects,
    validate: validate,
    stats: stats,
    stillPrompt: stillPrompt,
    videoPrompt: videoPrompt,
    load: load
  };

  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.ShotlistStudio = api; }
})(typeof window !== "undefined" ? window : this);
