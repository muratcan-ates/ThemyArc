// Unity 6 • Built-in 3D. Boş sahnede boş nesneye ekleyip Play'e bas.
// Alternatif başlangıç menüsü Tools > ThemyArc > Demo Sahnesi Oluştur.
// Panel, IMGUI kullanır. Harici giriş paketi ve motor sürücüsü gerekmez.
using UnityEngine;
using Pattern = ThemyArcKinematics.Pattern;

[DisallowMultipleComponent]
public sealed class ThemyArcDemo : MonoBehaviour
{
    [SerializeField] Camera view;
    [SerializeField] Light keyLight;
    [SerializeField] Light fillLight;
    [SerializeField] ThemyArcGait initial = ThemyArcGait.Default;

    static readonly int[] Counts = { 1, 2, 4, 8 };
    static readonly string[] Titles = { "Tek bacak tezgâhı", "İki ayaklı robot", "Dört ayaklı örümcek", "Sekiz ayaklı örümcek" };
    static readonly Color Mint = new Color32(88, 232, 203, 255);
    static readonly Color Gold = new Color32(255, 185, 76, 255);
    static readonly Color Sky = new Color32(176, 200, 217, 255);
    static readonly Color Panel = new Color32(14, 24, 36, 255);
    static readonly Color Control = new Color32(34, 54, 74, 255);
    static readonly Color Alert = new Color32(255, 114, 105, 255);
    const float Width = 292, Inner = Width - 40;
    int mode = 2;
    Pattern pattern;
    float height = 160, travel = 60, lift = 30, fraction = 0.6f, period = 4;
    float upper = 100, lower = 100;
    float azimuth = -32, elevation = 25, zoom = 1, phase;
    const float DefaultMass = 1f, DefaultLimit = 1.2f;
    float mass = DefaultMass, torqueLimit = DefaultLimit;
    bool playing = true, loadPanel;
    ThemyArcModel model;
    GUIStyle textStyle, buttonStyle;
    float UIScale => Mathf.Max(0.1f, Mathf.Min(1.6f, Mathf.Min(Screen.width / 735f, Screen.height / 836f)));

    // Menü ve tek bileşenli kurulum aynı sahne hazırlığını kullanır.
    public void PrepareStage()
    {
        if (view == null)
        {
            view = Camera.main;
            if (view == null)
            {
                view = new GameObject("ThemyArc Camera").AddComponent<Camera>();
                view.tag = "MainCamera";
                view.transform.SetParent(transform, false);
            }
        }
        view.clearFlags = CameraClearFlags.SolidColor;
        view.backgroundColor = new Color32(17, 30, 44, 255);
        view.orthographic = true;
        view.nearClipPlane = 0.01f;
        view.farClipPlane = 5f;
        if (keyLight == null)
            keyLight = Lamp("Ana ışık", new Vector3(52, -35, 0), new Color(1f, 0.93f, 0.83f), 1.12f);
        if (fillLight == null)
            fillLight = Lamp("Dolgu", new Vector3(24, 145, 0), new Color(0.62f, 0.84f, 1f), 0.78f);
        Aim();
    }

    Light Lamp(string title, Vector3 rotation, Color tint, float intensity)
    {
        var lamp = new GameObject(title).AddComponent<Light>();
        lamp.transform.SetParent(transform, false);
        lamp.transform.localRotation = Quaternion.Euler(rotation);
        lamp.type = LightType.Directional;
        lamp.color = tint;
        lamp.intensity = intensity;
        return lamp;
    }

    public void SetInitialGait(ThemyArcGait profile)
    {
        string error = profile.ValidationError();
        if (error != null) throw new System.ArgumentException(error);
        initial = profile;
        mode = System.Array.IndexOf(Counts, (int)initial.count);
        ResetMotion();
        if (model != null) SelectMode(mode);
    }

    void ResetMotion()
    {
        height = initial.height; travel = initial.travel; lift = initial.lift;
        fraction = initial.duty; period = initial.period;
        upper = initial.upper; lower = initial.lower;
        pattern = Counts[mode] >= 4 ? initial.Pattern : Pattern.Paired;
    }

    void Start()
    {
        string error = initial.ValidationError();
        if (error != null)
        {
            Debug.LogWarning($"Başlangıç profili geçersiz. {error} Varsayılan ayarlar kullanılacak.");
            initial = ThemyArcGait.Default;
        }
        SetInitialGait(initial);
        PrepareStage();
        SelectMode(mode);
    }

    void SelectMode(int next)
    {
        model?.Dispose();
        mode = next;
        if (Counts[mode] < 4) pattern = Pattern.Paired;
        model = new ThemyArcModel(transform, Counts[mode]);
        model.Draw(phase, height, travel, lift, fraction, upper, lower, pattern);
        Aim();
    }

    void OnDestroy()
    {
        model?.Dispose();
        model = null;
    }

    void Update()
    {
        if (playing) phase = Mathf.Repeat(phase + Time.deltaTime / period, 1f);
        model.Draw(phase, height, travel, lift, fraction, upper, lower, pattern);
        Aim();
    }

    void Aim()
    {
        float left = Width * UIScale / Mathf.Max(Screen.width, 1);
        view.rect = new Rect(left, 0f, 1f - left, 1f);
        float ratio = Mathf.Max(1, Screen.width * (1 - left)) / Mathf.Max(Screen.height, 1);
        view.aspect = ratio;
        float radius = mode == 0 ? 0.165f : mode == 1 ? 0.158f : mode == 2 ? 0.24f : 0.30f;
        view.orthographicSize = radius * Mathf.Max(1f, 1f / ratio) / zoom;
        Quaternion rotation = transform.rotation * Quaternion.Euler(elevation, azimuth, 0f);
        Vector3 focus = transform.position + transform.up * (mode == 0 ? 0.12f : height * 0.00052f);
        view.transform.SetPositionAndRotation(focus + rotation * Vector3.back, rotation);
    }

    static void Fill(Rect rect, Color color)
    {
        var old = GUI.color;
        GUI.color = color;
        GUI.DrawTexture(rect, Texture2D.whiteTexture);
        GUI.color = old;
    }

    void Label(float x, float y, float w, string value, Color color, int size = 13, bool right = false)
    {
        textStyle.fontSize = size;
        textStyle.alignment = right ? TextAnchor.MiddleRight : TextAnchor.MiddleLeft;
        textStyle.normal.textColor = color;
        GUI.Label(new Rect(x, y, w, 25f), value, textStyle);
    }

    bool Button(float x, float y, float width, string text, bool on = false)
    {
        Rect rect = new Rect(x, y, width, 30f);
        Fill(rect, on ? Mint : Control);
        buttonStyle.normal.textColor = on ? Panel : Color.white;
        GUI.Label(rect, text, buttonStyle);
        return GUI.Button(rect, GUIContent.none, GUIStyle.none);
    }

    float Slider(float y, string title, float value, float min, float max, string reading)
    {
        Label(20, y, 146, title, Sky);
        Label(166, y, 106, reading, Color.white, 13, true);
        return GUI.HorizontalSlider(new Rect(20, y + 26, Inner, 18), value, min, max);
    }

    static string MissingLoad(ThemyArcLoads.Status status)
    {
        switch (status)
        {
            case ThemyArcLoads.Status.NoContacts: return "Havada • Basan ayak yok";
            case ThemyArcLoads.Status.Unreachable: return "Hedef erişim dışında";
            case ThemyArcLoads.Status.BelowGround: return "Diz zeminin altında";
            default: return "Bekleniyor";
        }
    }

    void LoadControls()
    {
        mass = Slider(235, "Gövde kütlesi", mass, 0.5f, 5f, $"{mass:F2} kg");
        torqueLimit = Slider(277, "Eklem sınırı", torqueLimit, 0.05f, 4f, $"{torqueLimit:F2} N·m");
        var load = model.StaticLoad(mass);
        Label(20, 322, Inner, "Statik tahmin • Eşit düşey yük", Sky, 14);
        if (load.status == ThemyArcLoads.Status.Ready)
        {
            var m = load.moments;
            float fractionUsed = m.peak / torqueLimit;
            Color color = fractionUsed > 1 ? Alert : Mint;
            Label(20, 348, Inner, $"Ayak başına {load.normal:F2} N • {load.contacts} temas", Color.white);
            Label(20, 374, Inner, $"En yüksek tork • Bacak {load.leg + 1}", Sky);
            Label(20, 398, Inner, $"Kalça {Mathf.Abs(m.hip):F3}  •  Diz {Mathf.Abs(m.knee):F3} N·m", Color.white);
            Fill(new Rect(20, 431, Inner, 6), Control);
            Fill(new Rect(20, 431, Inner * Mathf.Min(1, fractionUsed), 6), color);
            string state = fractionUsed > 1 ? "Sınır aşıldı" : "Sınır kullanımı";
            Label(20, 441, Inner, $"{state}  %{fractionUsed * 100:F1}", color, 14);
        }
        else
        {
            Label(20, 350, Inner, "Tork tahmini yapılamadı", Gold, 14);
            Label(20, 375, Inner, MissingLoad(load.status), Color.white);
        }
        Label(20, 479, Inner, "g = 9,81 m/s² • Ayak yükleri düşey.", Sky, 12);
        Label(20, 501, Inner, "İvme ve gövde dengesi hesaplanmaz.", Sky, 12);
    }

    void OnGUI()
    {
        if (model == null) return;
        if (textStyle == null)
        {
            textStyle = new GUIStyle(GUI.skin.label) { fontStyle = FontStyle.Normal };
            buttonStyle = new GUIStyle(GUI.skin.label)
                { alignment = TextAnchor.MiddleCenter, fontSize = 13, fontStyle = FontStyle.Bold };
        }
        var previous = GUI.matrix;
        float scale = UIScale;
        GUI.matrix = Matrix4x4.Scale(new Vector3(scale, scale, 1f));
        Fill(new Rect(0, 0, Width, Screen.height / scale + 1), Panel);
        Label(20, 15, 155, "THEMYARC", Mint, 21);
        Label(166, 15, 106, "KİNEMATİK", Sky, 11, true);
        Label(20, 44, Inner, Titles[mode], Color.white, 17);
        for (int i = 0; i < Counts.Length; i++)
            if (Button(20 + i * 64f, 78, 60, Counts[i].ToString(), i == mode) && i != mode)
                SelectMode(i);

        if (Button(20, 118, 122, playing ? "Duraklat" : "Yürüt", playing)) playing = !playing;
        if (Button(150, 118, 122, "Sıfırla"))
        {
            phase = 0f; playing = false;
            ResetMotion();
            azimuth = -32; elevation = 25; zoom = 1;
            mass = DefaultMass; torqueLimit = DefaultLimit;
        }

        float manual = Slider(153, "Çevrim fazı", phase, 0f, 1f, $"{phase:F3}");
        if (Mathf.Abs(manual - phase) > 0.000001f) { phase = manual; playing = false; }
        if (Button(20, 198, 122, "Hareket", !loadPanel)) loadPanel = false;
        if (Button(150, 198, 122, "Statik yük", loadPanel)) loadPanel = true;
        if (loadPanel) LoadControls();
        else
        {
            period = Slider(235, "Çevrim süresi", period, 0.1f, 15f, $"{period:F2} s");
            height = Slider(277, "Kalça yüksekliği", height, 110f, 215f, $"{height:F0} mm");
            travel = Slider(319, "Yatay mesafe", travel, 10f, 100f, $"{travel:F0} mm");
            lift = Slider(361, "Ayak kaldırma", lift, 5f, 65f, $"{lift:F0} mm");
            fraction = Slider(403, "Basış oranı", fraction, 0.01f, 0.99f, $"%{fraction * 100:0.##}");
            upper = Slider(445, "Üst kol", upper, 65f, 145f, $"{upper:F1} mm");
            lower = Slider(487, "Alt kol", lower, 65f, 145f, $"{lower:F1} mm");
        }
        Fill(new Rect(20, 535, Inner, 1), Control);
        azimuth = Slider(540, "Kamera dönüşü", azimuth, -180f, 180f, $"{azimuth:F0}°");
        elevation = Slider(582, "Kamera eğimi", elevation, 0f, 89f, $"{elevation:F0}°");
        zoom = Slider(624, "Yakınlaştırma", zoom, 0.6f, 2f, $"{zoom:F2}×");

        var leg = model.First;
        int raised = Counts[mode] - model.ErrorCount - model.ContactCount;
        Label(20, 672, 128, $"Basış  {model.ContactCount}", Mint, 14);
        Label(148, 672, 124, $"Salınım  {raised}", Gold, 14, true);
        Label(20, 697, Inner, "Bacak 1    /    Yatay • Kalça • Diz", Sky, 12);
        Label(20, 718, Inner, !leg.reachable ? "Hedef erişim dışında" :
            $"{leg.yaw * Mathf.Rad2Deg:F1}°     {leg.pitch * Mathf.Rad2Deg:F1}°     {leg.bend * Mathf.Rad2Deg:F1}°",
            leg.reachable ? Color.white : Alert, 15);
        bool valid = model.ErrorCount == 0 && model.LowKnees == 0;
        string status = model.ErrorCount > 0 ? $"{model.ErrorCount} hedef erişim dışında"
            : model.LowKnees > 0 ? $"{model.LowKnees} diz zeminin altında" : "Anlık hedefler erişilebilir";
        Label(20, 747, Inner, status, valid ? Mint : Alert, 14);
        if (Counts[mode] >= 4)
        {
            if (Button(20, 774, 122, "İki grup", pattern == Pattern.Paired)) pattern = Pattern.Paired;
            if (Button(150, 774, 122, "Dalga", pattern == Pattern.Wave)) pattern = Pattern.Wave;
        }
        else Label(20, 774, Inner, "Sabit gövde", Sky, 12);
        var estimate = model.StaticLoad(mass);
        if (estimate.status == ThemyArcLoads.Status.Ready)
        {
            float peak = estimate.moments.peak;
            Label(20, 805, Inner, $"Statik tork  {peak:F3} / {torqueLimit:F2} N·m",
                  peak > torqueLimit ? Alert : Sky, 13);
        }
        else Label(20, 805, Inner, "Statik tork yok • " + MissingLoad(estimate.status), Gold, 11);
        GUI.matrix = previous;
    }
}
