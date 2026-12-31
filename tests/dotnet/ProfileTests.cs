using System;
using System.IO;
using UnityEngine;
using System.Reflection;
using Pattern = ThemyArcKinematics.Pattern;
#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
#endif
class ProfileTests
{
    static int checks;
    static void Check(bool ok) { if (!ok) throw new InvalidOperationException($"Profil kontrolü başarısız. Sıra {checks + 1}"); checks++; }
    public static void Run()
    {
        var json = "{\"schema\":\"ThemyArc/1\",\"count\":8,\"period\":1.0,\"duty\":0.6,\"height\":160,\"travel\":60,\"lift\":30,\"upper\":100,\"lower\":100}";
        string v2 = json.Replace("ThemyArc/1", "ThemyArc/2");
        string wave = v2.Insert(1, "\"gait\":\"wave\",");
        string paired = wave.Replace("wave", "paired");
        var p = JsonUtility.FromJson<ThemyArcGait>(json);
        Check(p.ValidationError() == null && p.Pattern == Pattern.Paired);
        Check(ThemyArcGait.Default.ValidationError() == null);
        var demo = new ThemyArcDemo();
        p.upper = 130; p.lower = 90; p.duty = 0.41f;
        demo.SetInitialGait(p);
        object Get(string key) => typeof(ThemyArcDemo).GetField(key, BindingFlags.NonPublic | BindingFlags.Instance).GetValue(demo);
        Check((int)Get("mode") == 3);
        Check((float)Get("period") == 1f);
        Check((float)Get("fraction") == 0.41f);
        Check((float)Get("upper") == 130f && (float)Get("lower") == 90f);
        Check((Pattern)Get("pattern") == Pattern.Paired);
        foreach (var invalid in new[] {
            v2, wave.Replace("wave", ""), wave.Replace("wave", "Wave"), wave.Replace("wave", "diagonal"),
            wave.Replace("ThemyArc/2", "ThemyArc/1"), wave.Replace("8,", "1,"), wave.Replace("8,", "2,")
        })
            Check(JsonUtility.FromJson<ThemyArcGait>(invalid).ValidationError() != null);
        foreach (int count in new[] { 1, 2, 4, 8 })
        {
            var q = JsonUtility.FromJson<ThemyArcGait>(paired);
            q.count = count;
            Check(q.ValidationError() == null && q.Pattern == Pattern.Paired);
        }
        foreach (var (count, name) in new[] {
            (1, "arc-1"), (2, "arc-2"), (4, "arc-4"), (8, "arc-8"),
            (4, "arc-4-wave"), (8, "arc-8-wave")
        })
        {
            string file = Path.Combine(AppContext.BaseDirectory, "examples", name + ".json");
            var sample = JsonUtility.FromJson<ThemyArcGait>(File.ReadAllText(file));
            Check(sample.ValidationError() == null && sample.count == count);
            demo.SetInitialGait(sample);
            bool isWave = name.EndsWith("-wave");
            Check((Pattern)Get("pattern") == (isWave ? Pattern.Wave : Pattern.Paired));
            Check((float)Get("fraction") == (isWave ? 1f - 1f / count : .6f));
        }
        for (int k = 0; k < 100; k++)
            for (int i = 0; i < 8; i++)
            {
                var s = ThemyArcKinematics.Evaluate(8, i, k / 100f, p.height, p.travel, p.lift, p.duty, p.upper, p.lower);
                Check(s.reachable && Math.Abs((s.knee - s.hip).magnitude - 130f) < 0.001f && Math.Abs((s.foot - s.knee).magnitude - 90f) < 0.001f);
            }
        foreach (var field in typeof(ThemyArcGait).GetFields(BindingFlags.Public | BindingFlags.Instance))
        {
            if (field.FieldType != typeof(float)) continue;
            foreach (float v in new[] { 0f, float.NaN, float.PositiveInfinity, float.NegativeInfinity, 5000f })
            {
                object q = p; field.SetValue(q, v); Check(((ThemyArcGait)q).ValidationError() != null);
            }
        }
        p.count = 1.3f; Check(p.ValidationError() != null);
        p = ThemyArcGait.Default; p.height = 110; p.upper = 65; p.lower = 65; p.period = .1f; p.duty = .01f; p.travel = 10; p.lift = 5; Check(p.ValidationError() == null);
        p.height = 215; p.upper = 145; p.lower = 145; p.period = 15; p.duty = .99f; p.travel = 100; p.lift = 65; Check(p.ValidationError() == null);
#if UNITY_EDITOR

        var importer = typeof(ThemyArcScene).GetMethod("Import", BindingFlags.NonPublic | BindingFlags.Static);
        EditorUtility.path = Path.Combine(AppContext.BaseDirectory, $"gait-{Guid.NewGuid():N}.json");
        try
        {
            foreach (var text in new[]
            {
                "", "[]", "{}", "{foo}", new string('x', 66000), json.Replace("ThemyArc/1", "ThemyArc/3"),
                json.Replace("1.0", "40.0"), json.Replace("0.6", "-1.0"),
                v2, wave.Replace("wave", "diagonal"), wave.Replace("8,", "2,")
            })
            {
                File.WriteAllText(EditorUtility.path, text);
                EditorUtility.error = "";
                importer.Invoke(null, null);
                Check(EditorUtility.error != "" && EditorSceneManager.hits == 0);
            }
            int expected = 0;
            foreach (var text in new[] { json, paired, wave })
            {
                EditorUtility.error = "";
                File.WriteAllText(EditorUtility.path, text);
                importer.Invoke(null, null);
                expected++;
                Check(EditorUtility.error == "" && EditorSceneManager.hits == expected);
            }
        }
        finally
        {
            File.Delete(EditorUtility.path);
        }
#endif
        Console.WriteLine($"Profil ve geometri için {checks} kontrol geçti.");
    }
}
