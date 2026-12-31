// Ortak geometri. +X ileri, +Y yukarı, +Z sağ. Uzunluklar mm, açılar radyan.
// Unity nesnesi, zaman ve görüntüleme bağımlılığı yok. Vector3 yalnızca koordinat taşır.
using System;
using UnityEngine;

public static class ThemyArcKinematics
{
    public enum Pattern { Paired, Wave }

    public struct Pose
    {
        public Vector3 mount, hip, knee, foot;
        public float yaw, pitch, bend;
        public bool stance, reachable;
    }

    public static Vector3 TargetMm(float phase, float height, float travel,
                                   float lift, float stanceFraction)
    {
        bool down = phase < stanceFraction;
        float t = down ? phase / stanceFraction : (phase - stanceFraction) / (1f - stanceFraction);
        float s = t * t * (3f - 2f * t);
        float x = travel * (down ? 0.5f - s : s - 0.5f);
        float h = down ? 0f : Mathf.Sin(Mathf.PI * t);
        return new Vector3(x, -height + lift * h * h, 0f);
    }

    // Açı sıfırı düşey aşağıdır. Diz açısı üst bağlantıya göre işaretlidir.
    public static bool TrySolve(float upper, float lower, bool reverse,
                                float xMm, float depthMm, out float q1, out float q2)
    {
        q1 = q2 = 0f;
        double a = upper, b = lower, x = xMm, d = depthMm;
        double r2 = x * x + d * d;
        if (!(a > 0 && b > 0 && d > 0 &&
              r2 >= (a - b) * (a - b) && r2 <= (a + b) * (a + b)))
            return false;
        // Erişim denetlendi. Acos sınırında yalnızca yuvarlama hatasını gider.
        double c = (r2 - a * a - b * b) / (2 * a * b);
        double knee = Math.Acos(Math.Max(-1.0, Math.Min(1.0, c)));
        if (reverse) knee = -knee;
        q1 = (float)(Math.Atan2(x, d) - Math.Atan2(b * Math.Sin(knee), a + b * Math.Cos(knee)));
        q2 = (float)knee;
        return true;
    }

    // Bacaklar önden arkaya ikişer sıralanır. Sıranın önce solu, sonra sağı.
    public static float PhaseOffset(int count, int i, Pattern pattern)
    {
        if (count != 1 && count != 2 && count != 4 && count != 8)
            throw new ArgumentOutOfRangeException(nameof(count));
        if (i < 0 || i >= count) throw new ArgumentOutOfRangeException(nameof(i));

        // İki grup yarım çevrim arayla basar. Dalga soldan arkaya, sağdan öne döner.
        int row = i / 2;
        if (pattern == Pattern.Paired) return 0.5f * ((row + i) % 2);
        if (pattern != Pattern.Wave || count < 4)
            throw new ArgumentOutOfRangeException(nameof(pattern));
        int rank = i % 2 == 0 ? row : count - 1 - row;
        return (count - rank) % count / (float)count;
    }

    public static Pose Evaluate(int count, int i, float phase, float height = 160f,
        float travel = 60f, float lift = 30f, float stanceFraction = 0.6f,
        float upper = 100f, float lower = 100f, Pattern pattern = Pattern.Paired)
    {
        if (!(stanceFraction > 0 && stanceFraction < 1 && lift >= 0 && travel >= 0 && height > 0))
            throw new ArgumentException("Geçersiz çevrim veya uzunluk.");

        int row = i / 2, side = i % 2 == 0 ? -1 : 1;
        float p = phase + PhaseOffset(count, i, pattern);
        p -= (float)Math.Floor(p);
        // Faz kaymasını eklerken yuvarlanan ayrılma anını salınıma dahil et.
        if (Mathf.Abs(p - stanceFraction) <= 2e-7f) p = stanceFraction;
        Vector3 motion = TargetMm(p, height, travel, lift, stanceFraction);
        Pose s = new Pose { stance = p < stanceFraction };
        Vector3 axis = Vector3.right;
        float horizontal = motion.x;

        if (count < 4)
        {
            // Tek bacak ve iki ayaklı model paralel XY düzlemlerinde hareket eder.
            s.mount = s.hip = new Vector3(0, height, count == 1 ? 0 : side * 32);
            s.foot = s.mount + motion;
        }
        else
        {
            // Kısa 28 mm'lik kalça kolu düşey eksen etrafında döner.
            // Ayağın nötr konumu radyal, salınım yönü her bacakta gövdeye göre +X.
            const float coxa = 28f, reach = 104f;
            float rowFactor = count == 4 ? 1 - 2 * row : 1 - 2 * row / 3f;
            float angle = rowFactor * (count == 4 ? 38f : 57f) * (Mathf.PI / 180f);
            s.mount = new Vector3(rowFactor * (count == 4 ? 46f : 75f), height, side * 36f);
            float dx = reach * Mathf.Sin(angle) + motion.x;
            float dz = side * reach * Mathf.Cos(angle);
            float radius = (float)Math.Sqrt(dx * dx + dz * dz);
            axis = new Vector3(dx / radius, 0f, dz / radius);
            s.yaw = (float)Math.Atan2(dx, side * dz) - angle; // Nötr yönün +X tarafı pozitif
            s.hip = s.mount + axis * coxa;
            s.foot = s.mount + new Vector3(dx, motion.y, dz);
            horizontal = radius - coxa;
        }

        s.reachable = TrySolve(upper, lower, count >= 4, horizontal, -motion.y,
                               out s.pitch, out s.bend);
        if (s.reachable)
            s.knee = s.hip + axis * (upper * Mathf.Sin(s.pitch))
                            + new Vector3(0f, -upper * Mathf.Cos(s.pitch), 0f);
        return s;
    }
}
