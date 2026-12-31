using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using Pattern = ThemyArcKinematics.Pattern;

internal static class ThemyArcScene
{
    const string ImportPath = "Tools/ThemyArc/JSON ile Demo Oluştur";
    const string Path = "Tools/ThemyArc/Demo Sahnesi Oluştur";

    [MenuItem(Path, true)]
    static bool CanCreate() => !EditorApplication.isPlayingOrWillChangePlaymode;

    [MenuItem(Path)]
    static void Create() => NewDemo(ThemyArcGait.Default);

    [MenuItem(ImportPath, true)]
    static bool CanImport() => CanCreate();

    [MenuItem(ImportPath)]
    static void Import()
    {
        string path = EditorUtility.OpenFilePanel("ThemyArc yürüyüş profilini seç", "", "json");
        if (string.IsNullOrEmpty(path)) return;
        ThemyArcGait gait;
        try
        {
            // Mevcut sahneyi değiştirmeden önce yalnız yerel veri alanlarını oku ve doğrula.
            if (new System.IO.FileInfo(path).Length > 65536)
            {
                Reject("Profil en fazla 64 KiB olabilir.");
                return;
            }
            string json = System.IO.File.ReadAllText(path).Trim();
            if (!json.StartsWith("{") || !json.EndsWith("}"))
            {
                Reject("Tek bir JSON nesnesi içeren yürüyüş profili seç.");
                return;
            }
            gait = JsonUtility.FromJson<ThemyArcGait>(json);
        }
        catch (System.Exception)
        {
            Reject("Dosya okunamadı veya JSON biçimi geçersiz.");
            return;
        }
        string error = gait.ValidationError();
        if (error != null) { Reject(error); return; }
        NewDemo(gait);
    }

    static void Reject(string reason) =>
        EditorUtility.DisplayDialog("ThemyArc profili açılamadı", reason, "Tamam");

    static void NewDemo(ThemyArcGait gait)
    {
        if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var demo = new GameObject("ThemyArc").AddComponent<ThemyArcDemo>();
        demo.SetInitialGait(gait);
        demo.PrepareStage();
        Selection.activeGameObject = demo.gameObject;
        EditorSceneManager.MarkSceneDirty(scene);
        Debug.Log("ThemyArc hazır. Play'e basıp Game penceresini aç. Sahneyi istersen Ctrl/Cmd+S ile kaydet.");
    }

    // Denetim, çizimden bağımsızdır. Bacak boylarını ve ileri kinematiği sınar.
    [MenuItem("Tools/ThemyArc/Kinematiği Doğrula")]
    static void ValidateLegs()
    {
        float worstMm = 0;
        int total = 0;
        foreach (var (n, pattern) in new[] {
            (1, Pattern.Paired), (2, Pattern.Paired), (4, Pattern.Paired), (8, Pattern.Paired),
            (4, Pattern.Wave), (8, Pattern.Wave)
        })
        {
            for (int k = 0; k <= 10000; k++)
            for (int i = 0; i < n; i++)
            {
                var s = ThemyArcKinematics.Evaluate(n, i, k / 10000f, pattern: pattern);
                Vector3 axis = Vector3.right;
                if (n >= 4)
                {
                    float rowFactor = n == 4 ? 1 - 2 * (i / 2) : 1 - 2 * (i / 2) / 3f;
                    float angle = rowFactor * (n == 4 ? 38f : 57f) * Mathf.PI / 180f + s.yaw;
                    axis = new Vector3(Mathf.Sin(angle), 0, (i % 2 == 0 ? -1 : 1) * Mathf.Cos(angle));
                }
                Vector3 hip = s.mount + axis * (n >= 4 ? 28f : 0f);
                Vector3 knee = hip + (axis * Mathf.Sin(s.pitch) - Vector3.up * Mathf.Cos(s.pitch)) * 100f;
                float distal = s.pitch + s.bend;
                Vector3 foot = knee + (axis * Mathf.Sin(distal) - Vector3.up * Mathf.Cos(distal)) * 100f;
                float error = (foot - s.foot).magnitude;
                if (!s.reachable || !(error < 0.001f) ||
                    !(Mathf.Abs((s.hip - s.knee).magnitude - 100f) < 0.001f) ||
                    !(Mathf.Abs((s.foot - s.knee).magnitude - 100f) < 0.001f))
                    throw new System.InvalidOperationException($"Çözüm hatası. Model {n}, {pattern}, bacak {i+1}, örnek {k}.");
                worstMm = Mathf.Max(worstMm, error);
                total++;
            }

            if (ThemyArcKinematics.Evaluate(n, 0, 0f, 210f, pattern: pattern).reachable)
                throw new System.InvalidOperationException($"Erişim sınırı hatası. Model {n}, {pattern}.");
        }
        Debug.Log($"ThemyArc • {total} bacak pozu doğrulandı. En büyük sayısal fark {worstMm:F7} mm.");
    }
}
