using System;
using UnityEngine;
using static System.Math;
using Pattern = ThemyArcKinematics.Pattern;
sealed class Verify
{
    static void Check(bool b, string detail = "failed") { if (!b) throw new InvalidOperationException(detail); }

    static void CheckWaveOrder(int[] order)
    {
        int count = order.Length;
        float duty = 1f - 1f / count;
        for (int rank = 0; rank < count; rank++)
        {
            float start = (float)rank / count;
            int i = order[rank];
            float offset = ThemyArcKinematics.PhaseOffset(count, i, Pattern.Wave);
            Check(offset == (rank == 0 ? 0f : 1f - start), "wave order");
            ThemyArcKinematics.Pose At(float t) =>
                ThemyArcKinematics.Evaluate(count, i, t, stanceFraction: duty, pattern: Pattern.Wave);
            Check(!At(start - .001f).stance && At(start).stance, "wave touchdown");
            Check(At(start + duty - .001f).stance && !At(start + duty).stance, "wave lift");
            Check(Abs(At(start - .5f / count).foot.y - 30f) < .001f, "wave mid-swing");
            Check((At(start - 1f).foot - At(start + 1f).foot).magnitude < .001f, "phase wrap");
            // %60 ayrılma anı ikilik tabanda tam temsil edilemez.
            Check(!ThemyArcKinematics.Evaluate(count, i, (start + .6f) % 1f, pattern: Pattern.Wave).stance,
                "wave duty boundary");
        }
    }

    static void RejectOffset(int count, int leg, Pattern pattern)
    {
        try { ThemyArcKinematics.Evaluate(count, leg, 0f, pattern: pattern); }
        catch (ArgumentOutOfRangeException) { return; }
        throw new InvalidOperationException("Geçersiz yürüyüş kabul edildi.");
    }

    // compare.js her satırda bir profil gönderir. Çıktı sırası CSV ile aynıdır.
    static void EmitPoses()
    {
        string json;
        while ((json = Console.ReadLine()) != null)
        {
            var p = JsonUtility.FromJson<ThemyArcGait>(json);
            string error = p.ValidationError();
            if (error != null) throw new ArgumentException(error);
            var poses = new System.Collections.Generic.List<object>();
            for (int k = 0; k <= 400; k++)
            for (int i = 0; i < p.count; i++)
            {
                var s = ThemyArcKinematics.Evaluate((int)p.count, i, k / 400f,
                    p.height, p.travel, p.lift, p.duty, p.upper, p.lower, p.Pattern);
                // Aynı geometrinin ileri, geri ve düşey kuvvet altında işaretli momenti.
                var m = s.reachable ? ThemyArcLoads.Torques(s, i % 2 == 0 ? 4.5f : -3.75f, 9.81f) : default;
                poses.Add(new {
                    loads = new[] { m.hip, m.knee, m.yaw, m.peak },
                    s.stance, s.reachable, foot = new[] { s.foot.x, s.foot.y, s.foot.z },
                    angles = new[] { s.yaw, s.pitch, s.bend }
                });
            }
            Console.WriteLine("POSES " + System.Text.Json.JsonSerializer.Serialize(poses));
        }
    }

    static void Main(string[] args)
    {
        if (args.Length == 1 && args[0] == "--emit-poses") { EmitPoses(); return; }
#if UNITY_EDITOR
        typeof(ThemyArcScene).GetMethod("ValidateLegs",System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Static).Invoke(null,null);
#endif
        ProfileTests.Run();
        LoadTests.Run();
        CheckWaveOrder(new[] { 0, 2, 3, 1 });
        CheckWaveOrder(new[] { 0, 2, 4, 6, 7, 5, 3, 1 });
        RejectOffset(1, 0, Pattern.Wave);
        RejectOffset(2, 0, Pattern.Wave);
        RejectOffset(4, -1, Pattern.Wave);
        RejectOffset(4, 4, Pattern.Wave);
        RejectOffset(8, 0, (Pattern)42);
        RejectOffset(6, 0, Pattern.Paired);
        double worst = 0; int n = 0;
        foreach (var (count, pattern) in new[] {
            (1, Pattern.Paired), (2, Pattern.Paired), (4, Pattern.Paired), (8, Pattern.Paired),
            (4, Pattern.Wave), (8, Pattern.Wave)
        })
        {
            int minDown = count, maxDown = 0;
            float duty = pattern == Pattern.Wave ? 1f - 1f / count : 0.6f;
            for (int k = 0; k <= 10000; k++)
            {
                int down = 0;
                for (int i = 0; i < count; i++)
                {
                    var s = ThemyArcKinematics.Evaluate(count, i, k / 10000f, stanceFraction: duty, pattern: pattern);
                    Check(s.reachable, "reach");
                    if (s.stance) down++;
                    Check(Abs((s.knee - s.hip).magnitude - 100) < 0.0001, "upper length");
                    Check(Abs((s.foot - s.knee).magnitude - 100) < 0.0001, "lower length");
                    Check(s.foot.y >= 0 && s.foot.y <= 30.001, "height");
                    float dx = s.foot.x - s.mount.x, dz = s.foot.z - s.mount.z;
                    Vector3 axis = Vector3.right;
                    if (count >= 4)
                    {
                        Check(Abs((s.hip - s.mount).magnitude - 28) < 0.0001, "coxa length");
                        float length = MathF.Sqrt(dx * dx + dz * dz);
                        axis = new Vector3(dx / length, 0, dz / length);
                        float angleBase = (count == 4 ? 1 - 2 * (i / 2) : 1 - 2 * (i / 2) / 3f) * (count == 4 ? 38f : 57f) * (MathF.PI / 180);
                        Check(Abs(Sin(s.yaw + angleBase) - axis.x) < 0.00001, "yaw");
                    }
                    Vector3 end = s.knee + axis * (100 * MathF.Sin(s.pitch + s.bend)) + new Vector3(0, -100 * MathF.Cos(s.pitch + s.bend), 0);
                    double err = (end - s.foot).magnitude;
                    Check(err < 0.0001, "kinematics");
                    worst = Max(err, worst); n++;
                }
                minDown = Min(minDown, down); maxDown = Max(maxDown, down);
            }
            if (pattern == Pattern.Wave)
                Check(minDown == count - 1 && maxDown == count - 1, "wave contact counts");
            else
                Check(minDown == count / 2 && maxDown == count, "stance counts");
            Console.WriteLine($"{count} bacak ({pattern}), basıştaki bacak sayısı {minDown}–{maxDown}");
            Check(!ThemyArcKinematics.Evaluate(count, 0, 0f, 210f, pattern: pattern).reachable, "unreachable");
        }
        Check(!ThemyArcKinematics.TrySolve(100, 80, true, 0, 15, out _, out _));
        Console.WriteLine($"{n} bacak pozu doğrulandı. En büyük sayısal fark {worst:F7} mm");
    }
}
