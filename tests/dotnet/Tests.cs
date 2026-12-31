using System;
using UnityEngine;
using static System.Math;
sealed class Verify
{
    static void Check(bool b, string detail = "failed") { if (!b) throw new InvalidOperationException(detail); }
    static void Main()
    {
#if UNITY_EDITOR
        typeof(ThemyArcScene).GetMethod("ValidateLegs",System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Static).Invoke(null,null);
#endif
        ProfileTests.Run();
        double worst = 0; int n = 0;
        foreach (int count in new[] { 1, 2, 4, 8 })
        {
            int minDown = count, maxDown = 0;
            for (int k = 0; k <= 10000; k++)
            {
                int down = 0;
                for (int i = 0; i < count; i++)
                {
                    var s = ThemyArcKinematics.Evaluate(count, i, k / 10000f);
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
            Check(minDown == count / 2 && maxDown == count, "stance counts");
            Console.WriteLine($"{count} bacak, basıştaki bacak sayısı {minDown}–{maxDown}");
            Check(!ThemyArcKinematics.Evaluate(count, 0, 0f, 210f).reachable, "unreachable");
        }
        Check(!ThemyArcKinematics.TrySolve(100, 80, true, 0, 15, out _, out _));
        Console.WriteLine($"{n} bacak pozu doğrulandı. En büyük sayısal fark {worst:F7} mm");
    }
}
