// Çizim parçaları başlangıçta üretilir. Her karede yalnızca konum, yön ve durum değişir.
using UnityEngine;
using Object = UnityEngine.Object;

internal sealed class ThemyArcModel
{
    readonly Transform root, chassis;
    readonly Material steel, shell, dark, brass, mint, amber, red, floor, grid;
    readonly Limb[] legs;
    readonly Material[] materials;
    public int ContactCount { get; private set; }
    public int LowKnees { get; private set; }
    public int ErrorCount { get; private set; }
    readonly ThemyArcKinematics.Pose[] poses;
    public ThemyArcKinematics.Pose First => poses[0];
    public ThemyArcLoads.Estimate StaticLoad(float mass) => ThemyArcLoads.StaticLoad(poses, mass);

    sealed class Limb
    {
        public Transform mount, coxa, hip, knee, upper, lower, piston, sleeve, pad, spot;
        public Renderer tip, ring;
    }

    static Material Paint(Material template, Color color, float metallic = 0f, float glow = 0f)
    {
        Material m = new Material(template);
        if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", color);
        if (m.HasProperty("_Color")) m.SetColor("_Color", color);
        if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", metallic);
        if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", 0.38f);
        if (m.HasProperty("_Glossiness")) m.SetFloat("_Glossiness", 0.38f);
        if (glow > 0 && m.HasProperty("_EmissionColor"))
        {
            m.EnableKeyword("_EMISSION");
            m.SetColor("_EmissionColor", color * glow);
        }
        return m;
    }

    public ThemyArcModel(Transform parent, int count)
    {
        root = new GameObject("ThemyArc • mm").transform;
        root.SetParent(parent, false);
        root.localScale = Vector3.one * 0.001f;
        // Şablonu sahnenin kendi render hattından al. Shader adı araması gerekmez.
        var tile = GameObject.CreatePrimitive(PrimitiveType.Cube);
        var template = tile.GetComponent<Renderer>().sharedMaterial;
        tile.SetActive(false);
        Object.Destroy(tile);
        dark = Paint(template, new Color32(28, 40, 53, 255), 0.2f);
        steel = Paint(template, new Color32(83, 109, 131, 255), 0.45f);
        shell = Paint(template, new Color32(219, 229, 226, 255), 0.24f);
        brass = Paint(template, new Color32(213, 138, 62, 255), 0.42f);
        mint = Paint(template, new Color32(45, 231, 197, 255), 0f, 0.52f);
        amber = Paint(template, new Color32(255, 177, 52, 255), 0f, 0.48f);
        red = Paint(template, new Color32(255, 66, 69, 255), 0f, 0.55f);
        floor = Paint(template, new Color32(19, 30, 44, 255));
        grid = Paint(template, new Color32(46, 67, 84, 255), 0f, 0.12f);
        materials = new[] { dark, steel, shell, brass, mint, amber, red, floor, grid };
        BuildStage();
        chassis = new GameObject("Gövde").transform;
        chassis.SetParent(root, false);
        BuildChassis(count);
        poses = new ThemyArcKinematics.Pose[count];
        legs = new Limb[count];
        for (int i = 0; i < count; i++) legs[i] = CreateLeg(i, count >= 4);
    }

    public void Dispose()
    {
        if (root != null)
        {
            root.gameObject.SetActive(false);
            Object.Destroy(root.gameObject);
        }
        foreach (Material m in materials) Object.Destroy(m);
    }

    static Transform Part(Transform parent, string name, PrimitiveType kind, Material mat,
                          Vector3 size, Vector3 pos = default)
    {
        GameObject part = GameObject.CreatePrimitive(kind);
        part.name = name;
        var collider = part.GetComponent<Collider>();
        if (collider != null) { collider.enabled = false; Object.Destroy(collider); }
        part.GetComponent<Renderer>().sharedMaterial = mat;
        Transform t = part.transform;
        t.SetParent(parent, false);
        t.localPosition = pos;
        t.localScale = size;
        return t;
    }

    static Transform Box(Transform parent, string name, Material mat, Vector3 size, Vector3 pos) =>
        Part(parent, name, PrimitiveType.Cube, mat, size, pos);

    static void Beam(Transform t, Vector3 a, Vector3 b, float width, float depth)
    {
        Vector3 delta = b - a;
        t.localPosition = (a + b) * 0.5f;
        t.localRotation = Quaternion.FromToRotation(Vector3.up, delta);
        t.localScale = new Vector3(width, delta.magnitude, depth);
    }

    void BuildStage()
    {
        Box(root, "Tezgâh", floor, new Vector3(2200, 8, 2200), new Vector3(0, -4.3f, 0));
        for (int i = -8; i <= 8; i++)
        {
            Material ink = i == 0 ? steel : grid;
            Box(root, "50 mm", ink, new Vector3(0.6f, 0.25f, 800), new Vector3(i * 50, -0.15f, 0));
            Box(root, "50 mm", ink, new Vector3(800, 0.25f, 0.6f), new Vector3(0, -0.15f, i * 50));
        }
        foreach (int side in new[] { -1, 1 })
        {
            var arrow = Box(root, "+X", brass, new Vector3(25, 0.5f, 3), new Vector3(238, 0, side * 7));
            arrow.localRotation = Quaternion.Euler(0, side * 35, 0);
        }
    }

    void BuildChassis(int count)
    {
        if (count == 1)
        {
            Box(root, "Taban", steel, new Vector3(76, 8, 65), new Vector3(0, 4, 67));
            Box(root, "Kızak", dark, new Vector3(25, 250, 27), new Vector3(0, 125, 67));
            Box(root, "Cetvel", brass, new Vector3(5, 242, 2), new Vector3(0, 126, 53));
            Box(chassis, "Bağlantı", steel, new Vector3(36, 23, 70), new Vector3(0, 0, 36));
            Box(chassis, "Kilit", shell, new Vector3(39, 31, 32), new Vector3(0, 0, 67));
            return;
        }
        float l = count == 8 ? 184 : count == 4 ? 124 : 48;
        Box(chassis, "Omurga", dark, new Vector3(l, 27, 78), Vector3.zero);
        Box(chassis, "Omuz", steel, new Vector3(l + 4, 10, 72), new Vector3(0, 8, 0));
        Box(chassis, "Kapak", shell, new Vector3(l - 8, 7, 58), new Vector3(0, 16, 0));
        Box(chassis, "Hat", brass, new Vector3(l - 6, 2, 8), new Vector3(0, 20, 0));
        Box(chassis, "Yön ışığı", mint, new Vector3(4, 6, 42), new Vector3(l / 2, -3, 0));
        for (int i = 0; i < 3; i++)
            Box(chassis, "Izgara", dark, new Vector3(3, 1, 41), new Vector3(-l * 0.39f + i * 6, 19.8f, 0));
    }

    Limb CreateLeg(int index, bool radial)
    {
        Transform p = new GameObject("Bacak " + (index + 1)).transform;
        p.SetParent(root, false);
        Limb l = new Limb();
        if (radial)
        {
            l.mount = Part(p, "Yatay mafsal", PrimitiveType.Cylinder, brass, new Vector3(23, 10, 23));
            l.coxa = Box(p, "Kalça kolu", steel, Vector3.one, Vector3.zero);
        }
        l.hip = Part(p, "Kalça", PrimitiveType.Sphere, brass, Vector3.one * 23f);
        l.upper = Box(p, "Üst kol", steel, Vector3.one, Vector3.zero);
        l.sleeve = Box(p, "Üst kapak", shell, Vector3.one, Vector3.zero);
        l.knee = Part(p, "Diz", PrimitiveType.Sphere, dark, Vector3.one * 21f);
        l.lower = Box(p, "Alt kol", brass, Vector3.one, Vector3.zero);
        l.piston = Box(p, "Alt kapak", shell, Vector3.one, Vector3.zero);
        l.pad = Part(p, "Pabuç", PrimitiveType.Cylinder, dark, new Vector3(17, 3, 17));
        l.tip = Part(p, "Faz", PrimitiveType.Cylinder, amber, new Vector3(18, 1.6f, 18)).GetComponent<Renderer>();
        l.spot = Part(p, "Hedef", PrimitiveType.Cylinder, amber, new Vector3(24, 0.28f, 24));
        l.ring = l.spot.GetComponent<Renderer>();
        return l;
    }

    public void Draw(float phase, float height, float travel, float lift, float fraction, float upper, float lower,
                     ThemyArcKinematics.Pattern pattern)
    {
        chassis.localPosition = Vector3.up * height;
        ContactCount = ErrorCount = LowKnees = 0;
        for (int i = 0; i < legs.Length; i++)
        {
            Limb l = legs[i];
            var s = ThemyArcKinematics.Evaluate(legs.Length, i, phase, height, travel, lift, fraction, upper, lower, pattern);
            poses[i] = s;
            if (s.stance && s.reachable) ContactCount++;
            if (!s.reachable) ErrorCount++;
            if (l.mount != null)
            {
                l.mount.localPosition = s.mount;
                Beam(l.coxa, s.mount, s.hip, 14, 14);
            }
            l.hip.localPosition = s.hip;
            Material state = !s.reachable ? red : s.stance ? mint : amber;
            l.tip.sharedMaterial = l.ring.sharedMaterial = state;
            l.pad.localPosition = s.foot + Vector3.up * 3.5f;
            l.tip.transform.localPosition = s.foot + Vector3.up * 7f;
            l.spot.localPosition = new Vector3(s.foot.x, 0.15f, s.foot.z);
            if (l.knee.gameObject.activeSelf != s.reachable)
            {
                l.upper.gameObject.SetActive(s.reachable);
                l.lower.gameObject.SetActive(s.reachable);
                l.sleeve.gameObject.SetActive(s.reachable);
                l.piston.gameObject.SetActive(s.reachable);
                l.knee.gameObject.SetActive(s.reachable);
            }
            if (!s.reachable) continue;
            if (s.knee.y < -0.001f) LowKnees++;
            l.knee.localPosition = s.knee;
            Beam(l.upper, s.hip, s.knee, 10, 10);
            Beam(l.sleeve, Vector3.Lerp(s.hip, s.knee, 0.13f), Vector3.Lerp(s.hip, s.knee, 0.74f), 15, 14);
            Beam(l.lower, s.knee, s.foot, 7, 7);
            Beam(l.piston, Vector3.Lerp(s.knee, s.foot, 0.23f), Vector3.Lerp(s.knee, s.foot, 0.81f), 11, 11);
        }
    }
}
