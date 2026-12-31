using System;
using Status = ThemyArcLoads.Status;
using K = ThemyArcKinematics;

static class LoadTests
{
    static int count;
    static void Check(bool ok)
    {
        if (!ok) throw new InvalidOperationException($"Yük sınaması {count+1} başarısız.");
        count++;
    }

    static void Near(float a, float b) => Check(Math.Abs(a - b) < 0.00001f);
    static void Reject(Action action)
    {
        try { action(); }
        catch (ArgumentException) { Check(true); return; }
        throw new InvalidOperationException("Geçersiz yük kabul edildi.");
    }

    public static void Run()
    {
        var mid = K.Evaluate(1, 0, 0.3f);
        var load = ThemyArcLoads.Torques(mid, 0, 9.81f);
        Near(load.hip, 0);
        Near(load.knee, 0.5886f);
        Near(load.peak, 0.5886f);
        load = ThemyArcLoads.Torques(mid, -5, 0);
        Near(load.hip, -0.8f);
        Near(load.knee, -0.4f);
        Near(load.yaw, 0f);
        Near(load.peak, 0.8f);
        var invalid = K.Evaluate(1, 0, 0.3f, 210f);
        var low = K.Evaluate(1, 0, 0.8f, 110f, upper:145, lower:65);
        var swing = K.Evaluate(1, 0, 0.8f);
        Check(ThemyArcLoads.StaticLoad(new[] {mid, invalid}, 1).status == Status.Unreachable);
        Check(ThemyArcLoads.StaticLoad(new[] {mid, low}, 1).status == Status.BelowGround);
        Check(ThemyArcLoads.StaticLoad(new[] {swing}, 1).status == Status.NoContacts);
        Reject(() => ThemyArcLoads.Torques(invalid, 0, 1));
        Reject(() => ThemyArcLoads.Torques(mid, float.NaN, 1));
        Reject(() => ThemyArcLoads.Torques(mid, 0, float.PositiveInfinity));
        Reject(() => ThemyArcLoads.StaticLoad(Array.Empty<K.Pose>(), 1));
        foreach (float bad in new[] {0f, -1f, float.PositiveInfinity, float.NaN})
        {
            Reject(() => ThemyArcLoads.StaticLoad(new[] {mid}, bad));
            Reject(() => ThemyArcLoads.StaticLoad(new[] {mid}, 1, bad));
        }
        foreach (var (n, pattern) in new[] {
            (1, K.Pattern.Paired), (2, K.Pattern.Paired), (4, K.Pattern.Paired),
            (8, K.Pattern.Paired), (4, K.Pattern.Wave), (8, K.Pattern.Wave)
        })
        {
            var poses = new K.Pose[n];
            for (int j = 0; j < 200; j++)
            {
                int contacts = 0;
                for (int i = 0; i < n; i++)
                {
                    poses[i] = K.Evaluate(n, i, j / 200f, pattern:pattern);
                    if (poses[i].stance) contacts++;
                }
                var r = ThemyArcLoads.StaticLoad(poses, 1f);
                if (contacts == 0)
                {
                    Check(r.status == Status.NoContacts);
                    continue;
                }
                Check(r.status == Status.Ready && r.contacts == contacts && poses[r.leg].stance);
                Near(r.normal * contacts, 9.81f);
                Near(r.moments.yaw, 0);
                Near(ThemyArcLoads.StaticLoad(poses, 2f).moments.peak, 2f * r.moments.peak);
                Near(ThemyArcLoads.StaticLoad(poses, 1f, 1.62f).normal, 1.62f/contacts);
                for (int i = 0; i < n; i++)
                    if (poses[i].stance)
                        Check(ThemyArcLoads.Torques(poses[i], 0, r.normal).peak <= r.moments.peak);
            }
        }
        Console.WriteLine($"{count} eklem momenti ve statik yük kontrolü geçti.");
    }
}
