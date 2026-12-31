// .NET testleri için asgari API taklitleri. Grafik ve editör işlemleri gerçekleştirilmez.
using System;
using UnityEngine;
namespace UnityEngine
{
    public class DisallowMultipleComponent : Attribute
    { }
    public class MinAttribute : Attribute
    {
        public MinAttribute(float n) { }
    }
    public class RangeAttribute : Attribute
    {
        public RangeAttribute(float a, float b) { }
    }
    public class TooltipAttribute : Attribute
    {
        public TooltipAttribute(string s) { }
    }
    public class HeaderAttribute : Attribute
    {
        public HeaderAttribute(string s) { }
    }
    public class MonoBehaviour : Component
    {
        public bool enabled = true;
    }
    public struct Vector3
    {
        public float x, y, z;
        public Vector3(float x, float y, float z) { this.x = x; this.y = y; this.z = z; }
        public static Vector3 up => new(0, 1, 0);
        public static Vector3 back => new(0, 0, -1);
        public static Vector3 Lerp(Vector3 a, Vector3 b, float t) => a + (b - a) * t;
        public static Vector3 zero => new(0, 0, 0);
        public static Vector3 right => new(1, 0, 0);
        public static Vector3 one => new(1, 1, 1);
        public float magnitude => MathF.Sqrt(x * x + y * y + z * z);
        public static Vector3 operator +(Vector3 a, Vector3 b) => new(a.x + b.x, a.y + b.y, a.z + b.z);
        public static Vector3 operator -(Vector3 a, Vector3 b) => new(a.x - b.x, a.y - b.y, a.z - b.z);
        public static Vector3 operator *(Vector3 a, float b) => new(a.x * b, a.y * b, a.z * b);
    }
    public static class Mathf
    {
        public static float Max(float a, float b) => MathF.Max(a, b);
        public static float Min(float a, float b) => MathF.Min(a, b);
        public static float Abs(float a) => MathF.Abs(a);
        public static float Repeat(float a, float b) => a % b;
        public static float Sin(float v) => MathF.Sin(v);
        public static float Cos(float v) => MathF.Cos(v);
        public const float PI = MathF.PI;
        public const float Rad2Deg = 180 / MathF.PI;
    }
    public class Transform : Object
    {
        public GameObject gameObject;
        public Vector3 position, localPosition, localScale, up;
        public Quaternion rotation, localRotation;
        public void SetParent(Transform t, bool b) { }
        public T GetComponent<T>() => default;
        public void SetPositionAndRotation(Vector3 p, Quaternion q) { }
    }
    public struct Quaternion
    {
        public static Quaternion Euler(float x, float y, float z) => default;
        public static Quaternion Euler(Vector3 v) => default;
        public static Vector3 operator *(Quaternion q, Vector3 v) => v;
        public static Quaternion operator *(Quaternion q, Quaternion r) => q;
        public static Quaternion FromToRotation(Vector3 a, Vector3 b) => default;
    }
    public struct Matrix4x4
    {
        public static Matrix4x4 Scale(Vector3 v) => default;
        public static Matrix4x4 TRS(Vector3 a, Quaternion b, Vector3 c) => default;
        public Vector3 MultiplyPoint3x4(Vector3 a) => a;
        public static Matrix4x4 operator *(Matrix4x4 a, Matrix4x4 b) => a;
    }
    public struct Color
    {
        public static Color operator *(Color c, float f) => default;
        public Color(float r, float g, float b) { }
        public static Color white => default;
    }
    public static class Gizmos
    {
        public static Matrix4x4 matrix;
        public static Color color;
        public static void DrawCube(Vector3 p, Vector3 s) { }
        public static void DrawLine(Vector3 a, Vector3 b) { }
        public static void DrawSphere(Vector3 a, float r) { }
        public static void DrawWireSphere(Vector3 a, float r) { }
    }
    public static class Application
    {
        public static bool isPlaying = false;
    }
    public static class Time
    {
        public static float deltaTime = 0;
        public static double timeAsDouble = 0;
    }
}
namespace UnityEditor
{
    public static class Handles
    {
        public static void Label(Vector3 position, string text) { }
    }
}
