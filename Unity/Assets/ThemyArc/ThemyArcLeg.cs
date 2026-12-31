// ThemyArc • ARC-01 | Unity 6 | Tek bacak için düzlemsel ters kinematik
// ThemyArcKinematics.cs ile aynı klasörde tut. Boş bir GameObject'e ekle. Scene > 2D ve Gizmos açıkken
// nesneyi seçip F'ye bas, kalçaya yakınlaş. Inspector'da bileşeni açık tut.
// Fazı elle sürükle veya Play'e basıp Scene'e dön. Başka paket gerekmiyor.
// Yerel +X ileri, +Y yukarı. 1 Unity birimi = 1 m. Nesnenin ölçeği kullanılmaz.
// Bu çizim temas, dinamik, çarpışma veya motor sınırlarını modellemez.

using UnityEngine;
#if UNITY_EDITOR
using UnityEditor;
#endif

[DisallowMultipleComponent]
public sealed class ThemyArcLeg : MonoBehaviour
{
    [Header("Bağlantı boyları ve ayak yolu (mm)")]
    [Min(1f), Tooltip("Kalça merkezinden diz merkezine uzaklık.")]
    public float upperMm = 100f;
    [Min(1f), Tooltip("Diz merkezinden ayak temas noktasına uzaklık.")]
    public float lowerMm = 100f;
    [Min(1f), Tooltip("Kalça ile zemin arasındaki düşey uzaklık.")]
    public float hipHeightMm = 160f;
    [Min(0f), Tooltip("En öndeki ve en arkadaki ayak hedefi arasındaki mesafe.")]
    public float travelMm = 60f;
    [Min(0f), Tooltip("Ayağın yerden en fazla yükseldiği mesafe. Kalça yüksekliğinden küçük olmalı.")]
    public float liftMm = 30f;
    [Tooltip("Aynı ayak hedefine ulaşan diğer diz yönünü gösterir.")]
    public bool reverseKnee;

    [Header("Adım çevrimi")]
    [Range(0.05f, 0.95f), Tooltip("Çevrimin ayak yerdeyken geçen oranı.")]
    public float stanceFraction = 0.6f;
    [Min(0.1f), Tooltip("Bir ayak çevriminin süresi (saniye).")]
    public float periodSeconds = 4f;
    [Range(0f, 1f), Tooltip("Düzenlerken fazı elle değiştir. Play sırasında otomatik ilerlemeyi kapatarak da kullanabilirsin.")]
    public float phase = 0f;
    [Tooltip("Play sırasında seçili fazdan başlayarak bacağı hareket ettirir.")]
    public bool animateInPlayMode = true;
    [Tooltip("Scene görünümünde açıları ve ayak konumunu gösterir.")]
    public bool showLabels = true;

    // Kalça sabit olduğu için yere basan ayak gövdeye göre geriye gider.
    public Vector3 TargetMm(float p) =>
        ThemyArcKinematics.TargetMm(p, hipHeightMm, travelMm, liftMm, stanceFraction);

    public bool TrySolve(float xMm, float depthMm, out float q1, out float q2) =>
        ThemyArcKinematics.TrySolve(upperMm, lowerMm, reverseKnee, xMm, depthMm, out q1, out q2);

#if UNITY_EDITOR
    static readonly Color Gold = new Color(1f, 0.76f, 0.24f);
    static readonly Color Mint = new Color(0.14f, 0.96f, 0.80f);
    static readonly Color Alert = new Color(1f, 0.25f, 0.23f);

    static Vector3 Segment(float length, float radians) =>
        new Vector3(length * Mathf.Sin(radians), -length * Mathf.Cos(radians), 0f);

    static void Label(Vector3 point, string text)
    {
        Handles.Label(Gizmos.matrix.MultiplyPoint3x4(point + Vector3.right * 9f), text);
    }

    static void Rod(Vector3 start, Vector3 end, Color color)
    {
        Vector3 delta = end - start;
        Matrix4x4 original = Gizmos.matrix;
        Gizmos.color = color;
        Gizmos.matrix = original * Matrix4x4.TRS((start + end) * 0.5f,
            Quaternion.FromToRotation(Vector3.right, delta), Vector3.one);
        Gizmos.DrawCube(Vector3.zero, new Vector3(delta.magnitude, 4f, 3f));
        Gizmos.matrix = original;
    }

    void DrawPath()
    {
        float edge = travelMm * 0.5f + 32f;
        Gizmos.color = new Color(0.67f, 0.73f, 0.80f);
        for (int i = 0; i < 32; i += 2)
        {
            Vector3 left = new Vector3(-edge + i * edge / 16f, -hipHeightMm, 0f);
            Gizmos.DrawLine(left, left + Vector3.right * (edge / 16f));
        }

        // Her fazı ayrı örnekle. İki uç ve havadaki en yüksek nokta tam seçilir.
        Vector3 prev = TargetMm(0f);
        bool valid = TrySolve(prev.x, -prev.y, out _, out _);
        for (int i = 1; i <= 96; i++)
        {
            float p = i <= 48 ? stanceFraction * (i / 48f)
                : stanceFraction + (1f - stanceFraction) * ((i - 48) / 48f);
            Vector3 next = TargetMm(p);
            bool reachable = TrySolve(next.x, -next.y, out _, out _);
            Gizmos.color = !valid || !reachable ? Alert : (i <= 48 ? Gold : Mint);
            Gizmos.DrawLine(prev, next);
            valid = reachable;
            prev = next;
        }
    }

    void OnDrawGizmos()
    {
        if (!enabled) return;
        Matrix4x4 oldMatrix = Gizmos.matrix;
        Color oldColor = Gizmos.color;
        try
        {
            Gizmos.matrix = Matrix4x4.TRS(transform.position, transform.rotation, Vector3.one * 0.001f);
            if (!(upperMm > 0 && lowerMm > 0 && hipHeightMm > liftMm &&
                  liftMm >= 0 && travelMm >= 0 && stanceFraction > 0 &&
                  stanceFraction < 1 && periodSeconds > 0 && phase >= 0 && phase <= 1))
            {
                Label(Vector3.zero, "Ölçüleri ve çevrimi kontrol et. Ayak kalçanın altında kalmalı.");
                return;
            }

            DrawPath();
            float p = Application.isPlaying && animateInPlayMode
                ? (float)((phase + Time.timeAsDouble / periodSeconds) % 1.0) : phase;
            Vector3 target = TargetMm(p);
            Gizmos.color = Color.white;
            Gizmos.DrawSphere(Vector3.zero, 5f);
            if (!TrySolve(target.x, -target.y, out float q1, out float q2))
            {
                Gizmos.color = Alert;
                Gizmos.DrawWireSphere(target, 6f);
                Label(target, "Hedef erişim dışında");
                return;
            }

            Vector3 knee = Segment(upperMm, q1);
            Vector3 foot = knee + Segment(lowerMm, q1 + q2);
            Rod(Vector3.zero, knee, Gold);
            Rod(knee, foot, Mint);
            Gizmos.color = Color.white;
            Gizmos.DrawSphere(knee, 5f);
            Gizmos.color = p < stanceFraction || p == 1f ? Gold : Mint;
            Gizmos.DrawSphere(foot, 4f);
            if (showLabels)
            {
                string state = p < stanceFraction || p == 1f ? "Basış" : "Salınım";
                Label(Vector3.zero, $"Kalça  {q1 * Mathf.Rad2Deg:F1}°");
                Label(knee, $"Diz  {q2 * Mathf.Rad2Deg:F1}°");
                Label(foot, $"{state}   ({foot.x:F1}, {foot.y:F1}) mm");
            }
        }
        finally
        {
            Gizmos.matrix = oldMatrix;
            Gizmos.color = oldColor;
        }
    }
#endif
}
