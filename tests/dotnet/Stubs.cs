// .NET testleri için asgari API taklitleri. Grafik ve editör işlemleri gerçekleştirilmez.
using System;
using UnityEngine;
namespace UnityEngine
{
    public class SerializeField : Attribute
    { }
    public class Object
    {
        public static void Destroy(Object o) { }
        public string name;
    }
    public class Component : Object
    {
        public Transform transform;
        public GameObject gameObject;
        public string tag;
    }
    public class GameObject : Object
    {
        public GameObject(string s) { }
        public bool activeSelf;
        public Transform transform;
        public static GameObject CreatePrimitive(PrimitiveType t) => default;
        public T GetComponent<T>() => default;
        public T AddComponent<T>() => default;
        public void SetActive(bool b) { }
    }
    public class Collider : Component
    {
        public bool enabled;
    }
    public class Renderer : Component
    {
        public Material sharedMaterial;
    }
    public enum PrimitiveType
    { Cube, Cylinder, Sphere }
    public class Material : Object
    {
        public Material(Material m) { }
        public bool HasProperty(string n) => true;
        public void SetColor(string n, Color c) { }
        public void SetFloat(string n, float f) { }
        public void EnableKeyword(string n) { }
    }
    public struct Color32
    {
        public Color32(byte r, byte g, byte b, byte a) { }
        public static implicit operator Color(Color32 c) => default;
    }
    public class Camera : Component
    {
        public static Camera main;
        public CameraClearFlags clearFlags;
        public Color backgroundColor;
        public bool orthographic;
        public float nearClipPlane, farClipPlane, aspect, orthographicSize;
        public Rect rect;
    }
    public enum CameraClearFlags
    { SolidColor }
    public class Light : Component
    {
        public LightType type;
        public Color color;
        public float intensity;
    }
    public enum LightType
    { Directional }
    public static class Screen
    {
        public static int width, height;
    }
    public struct Rect
    {
        public Rect(float x, float y, float w, float h) { }
    }
    public enum TextAnchor
    { MiddleLeft, MiddleRight, MiddleCenter }
    public enum FontStyle
    { Normal, Bold }
    public class GUIStyle
    {
        public GUIStyle(GUIStyle g) { }
        public int fontSize;
        public FontStyle fontStyle;
        public TextAnchor alignment;
        public GUIStyleState normal;
        public static GUIStyle none;
    }
    public class GUIStyleState
    {
        public Color textColor;
    }
    public class GUIContent
    {
        public static GUIContent none;
    }
    public class Texture2D
    {
        public static Texture2D whiteTexture;
    }
    public class GUISkin
    {
        public GUIStyle label;
    }
    public static class GUI
    {
        public static Matrix4x4 matrix;
        public static GUISkin skin;
        public static Color color;
        public static void DrawTexture(Rect rect, Texture2D t) { }
        public static void Label(Rect r, string val, GUIStyle s) { }
        public static bool Button(Rect r, GUIContent c, GUIStyle s) => false;
        public static float HorizontalSlider(Rect r, float value, float min, float max) => value;
    }
    public static class Debug
    {
        public static void LogWarning(string s) { Console.WriteLine(s); }
        public static void Log(string l) { Console.WriteLine(l); }
    }
}
namespace UnityEditor
{
    public class MenuItem : Attribute
    {
        public MenuItem(string name, bool val = false) { }
    }
    public static class Selection
    {
        public static GameObject activeGameObject;
    }
    public static class EditorApplication
    {
        public static bool isPlayingOrWillChangePlaymode;
    }
}
namespace UnityEditor.SceneManagement
{
    public static class EditorSceneManager
    {
        public static int hits;
        public static bool SaveCurrentModifiedScenesIfUserWantsTo() { hits++; return false; }
        public static int NewScene(NewSceneSetup setup, NewSceneMode mode) => 0;
        public static bool MarkSceneDirty(int i) => true;
    }
    public enum NewSceneSetup
    { EmptyScene }
    public enum NewSceneMode
    { Single }
}
namespace UnityEngine
{
    public static class JsonUtility
    {
        public static T FromJson<T>(string json) => System.Text.Json.JsonSerializer.Deserialize<T>(json, new System.Text.Json.JsonSerializerOptions { IncludeFields = true });
    }
}
namespace UnityEditor
{
    public static class EditorUtility
    {
        public static string path = "", error = "";
        public static string OpenFilePanel(string title, string dir, string type) => path;
        public static bool DisplayDialog(string title, string msg, string ok) { error = msg; return true; }
    }
}
