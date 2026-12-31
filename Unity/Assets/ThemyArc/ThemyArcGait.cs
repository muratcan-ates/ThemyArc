// Dışarıdan alınan profillerde eksik sayılar sıfır olur ve doğrulamadan geçemez.
[System.Serializable]
public struct ThemyArcGait
{
    [UnityEngine.Tooltip("ThemyArc/2 için yürüyüş adını belirt. ThemyArc/1 için gait alanını boş bırak.")]
    public string schema;
    [UnityEngine.Tooltip("paired tüm modellerde geçerlidir. wave yalnızca 4 ve 8 bacakta kullanılır.")]
    public string gait;
    public float count, period, duty, height, travel, lift, upper, lower;

    public ThemyArcKinematics.Pattern Pattern => gait == "wave"
        ? ThemyArcKinematics.Pattern.Wave : ThemyArcKinematics.Pattern.Paired;

    public static ThemyArcGait Default => new ThemyArcGait {
        schema = "ThemyArc/2", gait = "paired", count = 4, period = 4f, duty = 0.6f,
        height = 160, travel = 60, lift = 30, upper = 100, lower = 100
    };

    static bool Within(float x, float min, float max) =>
        !float.IsNaN(x) && !float.IsInfinity(x) && x >= min && x <= max;

    public string ValidationError()
    {
        if (schema == "ThemyArc/1")
        {
            if (!string.IsNullOrEmpty(gait)) return "gait alanı için ThemyArc/2 kullan.";
        }
        else if (schema == "ThemyArc/2")
        {
            if (gait != "paired" && gait != "wave") return "gait alanı paired veya wave olmalı.";
        }
        else return "Beklenen şema ThemyArc/1 veya ThemyArc/2.";
        if (count != 1 && count != 2 && count != 4 && count != 8) return "count yalnızca 1, 2, 4 veya 8 olabilir.";
        if (gait == "wave" && count < 4) return "Dalga yürüyüşü için 4 veya 8 bacak seç.";
        if (!Within(period, 0.1f, 15f)) return "period aralığı 0,1–15 saniye.";
        if (!Within(duty, 0.01f, 0.99f)) return "duty aralığı 0,01–0,99.";
        if (!Within(height, 110f, 215f)) return "height aralığı 110–215 mm.";
        if (!Within(travel, 10f, 100f)) return "travel aralığı 10–100 mm.";
        if (!Within(lift, 5f, 65f)) return "lift aralığı 5–65 mm.";
        if (!Within(upper, 65f, 145f)) return "upper aralığı 65–145 mm.";
        if (!Within(lower, 65f, 145f)) return "lower aralığı 65–145 mm.";
        return null;
    }
}
