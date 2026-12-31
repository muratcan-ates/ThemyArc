// Kuvvetler N, konumlar mm. JᵀF dış yük momentini N·m olarak verir.
// Statik tutuş için gereken karşı moment, bulunan işaretin tersidir.
using System;
using UnityEngine;
using Pose = ThemyArcKinematics.Pose;

public static class ThemyArcLoads
{
    public readonly struct Moments
    {
        public readonly float hip, knee, yaw, peak;
        public Moments(float hip, float knee, float yaw)
        {
            this.hip = hip;
            this.knee = knee;
            this.yaw = yaw;
            peak = Mathf.Max(Mathf.Abs(hip), Mathf.Max(Mathf.Abs(knee), Mathf.Abs(yaw)));
        }
    }

    // Yatay dönüşte iki tarafta da +X yönünü pozitif alıyoruz.
    // Kalça ve diz düzlemi için ilk eksen, kısa kalça kolunun doğrultusudur.
    public static Moments Torques(Pose s, float fx, float fy)
    {
        if (!s.reachable) throw new ArgumentException("Hedef erişim dışında.", nameof(s));
        if (float.IsNaN(fx) || float.IsInfinity(fx) || float.IsNaN(fy) || float.IsInfinity(fy))
            throw new ArgumentException("Kuvvetler sonlu olmalı.");
        Vector3 arm = s.hip - s.mount;
        float length = arm.magnitude;
        Vector3 axis = length > 0f ? arm * (1f / length) : Vector3.right;

        float Pitch(Vector3 pivot)
        {
            Vector3 r = s.foot - pivot;
            float radial = r.x * axis.x + r.z * axis.z;
            return (radial * fy - r.y * axis.x * fx) * 0.001f;
        }

        float yaw = Mathf.Abs(s.foot.z - s.mount.z) * fx * 0.001f;
        return new Moments(Pitch(s.hip), Pitch(s.knee), yaw);
    }

    public enum Status { Unavailable, Ready, Unreachable, BelowGround, NoContacts }

    public readonly struct Estimate
    {
        public readonly Status status;
        public readonly int contacts, leg;
        public readonly float normal;
        public readonly Moments moments;

        public Estimate(Status status, int contacts = 0, int leg = -1,
                        float normal = 0f, Moments moments = default)
        {
            this.status = status;
            this.contacts = contacts;
            this.leg = leg;
            this.normal = normal;
            this.moments = moments;
        }
    }

    // Yalnız düşey, eşit paylaştırılmış yük. Gövdenin moment dengesi çözülmez.
    // Tüm pozlar geçerliyse, en yüksek mutlak eklem momentine sahip bacağı döndürür.
    public static Estimate StaticLoad(Pose[] poses, float mass, float gravity = 9.81f)
    {
        if (poses == null || poses.Length == 0) throw new ArgumentException("En az bir bacak gerekli.");
        if (!(mass > 0 && gravity > 0) || float.IsInfinity(mass * gravity))
            throw new ArgumentException("Kütle ve yer çekimi pozitif, sonlu olmalı.");
        int contacts = 0;
        bool below = false;
        foreach (Pose pose in poses)
        {
            if (!pose.reachable) return new Estimate(Status.Unreachable);
            if (pose.knee.y < -0.001f) below = true;
            if (pose.stance) contacts++;
        }
        if (below) return new Estimate(Status.BelowGround);
        if (contacts == 0) return new Estimate(Status.NoContacts);
        float normal = mass * gravity / contacts;
        int maxLeg = -1;
        Moments load = default;
        for (int i = 0; i < poses.Length; i++)
        {
            if (!poses[i].stance) continue;
            Moments current = Torques(poses[i], 0, normal);
            if (maxLeg < 0 || current.peak > load.peak)
            {
                maxLeg = i;
                load = current;
            }
        }
        return new Estimate(Status.Ready, contacts, maxLeg, normal, load);
    }
}
