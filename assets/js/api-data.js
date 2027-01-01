/* PumpkinLoaderDev - every API entry, rendered into cards by site.js and used by the search.
   set: c (PL_API, PumpkinLoader.h) | helpers (PLHelpers.hpp) | lua (Lua mods).  since = PL_API version. */
window.PL_API = [
  // ================================================================== C API: setup
  { set: "c", group: "Getting in", name: "PL_ModInit", since: "API v1",
    sig: 'extern "C" __declspec(dllexport) int PL_ModInit(const PL_API* api, const char* modDir);',
    desc: "<p>The one function your DLL must export. PumpkinLoader calls it once, on the <b>game thread</b>, after the engine is ready. Keep the <code>api</code> pointer: every other function lives in it.</p>",
    params: [["api", "the loader's function table (<code>PL_API</code>). Stays valid for the whole game."], ["modDir", "your mod folder, e.g. <code>...\\PumpkinLoader\\Mods\\MyMod</code> (UTF-8, no trailing slash)."]],
    returns: "<code>0</code> when your mod started fine. Anything else is written to the log as a failed start.",
    example: `#include <PumpkinLoader/PumpkinLoader.h>

static const PL_API* g_api;

extern "C" __declspec(dllexport) int PL_ModInit(const PL_API* api, const char* modDir) {
    g_api = api;
    api->Log("MyMod", "hello from my first mod!");
    return 0;
}`, open: true, see: ["PL_API", "Init"] },
  { set: "c", group: "Getting in", name: "PL_API", since: "API v1",
    sig: `typedef struct PL_API {
    uint32_t size;     /* sizeof(PL_API) as built by the loader */
    uint32_t version;  /* PL_API_VERSION of the loader, now 5 */
    /* ...function pointers, see below... */
} PL_API;`,
    desc: "<p>The table of functions the loader gives you. Newer loaders only <i>add</i> functions at the end, so a mod built for v2 keeps working on v5. Check <code>api-&gt;version</code> before you use a function marked \"since v2\" or later.</p>",
    example: `if (api->version >= 3) api->AddConsoleCommand("MyMod", "hi", "says hi", OnHi, nullptr);
else api->Log("MyMod", "PumpkinLoader is too old for console commands");` },
  { set: "c", group: "Getting in", name: "PL_Object", since: "API v1", sig: "typedef struct PL_Object PL_Object;",
    desc: "<p>A pointer to any Unreal object: an actor, a class, a function, a texture... You never look inside it yourself: pass it to the API functions. Objects can disappear (level change, loading a save), so don't keep them for a long time without checking.</p>" },
  { set: "c", group: "Getting in", name: "PL_PropertyInfo", since: "API v1",
    sig: `typedef struct PL_PropertyInfo {
    int32_t offset;       /* byte offset inside the object / parameter block */
    int32_t elementSize;  /* bytes per element */
    int32_t arrayDim;     /* 1 for normal fields */
    uint8_t boolMask;     /* BoolProperty: bit inside the byte at offset (0xFF = plain bool) */
    char type[48];        /* "IntProperty", "FloatProperty", "BoolProperty", ... */
    PL_Object* property;  /* the UProperty itself */
} PL_PropertyInfo;`,
    desc: "<p>Describes one field of an object or one parameter of a function. Filled by <code>GetPropertyInfo</code>.</p>", see: ["GetPropertyInfo", "Field"] },

  // ================================================================== C API: log
  { set: "c", group: "Log & chat", name: "Log", since: "API v1", sig: "void (*Log)(const char* modName, const char* message);",
    desc: "<p>Writes <code>[modName] message</code> to <code>PumpkinLoader.log</code> and to the loader's CONSOLE page.</p>",
    params: [["modName", "shown in brackets in front of the line"], ["message", "UTF-8 text"]],
    example: `api->Log("MyMod", "ready");   // [MyMod] ready`, see: ["Logf"] },
  { set: "c", group: "Log & chat", name: "ChatPrint", since: "API v2", sig: "void (*ChatPrint)(const char* text);",
    desc: "<p>Shows a line in the game's chat window. The line is queued and appears on the next game tick, so a reply from a chat hook shows after the player's own message. Needs a loaded save.</p>",
    params: [["text", "UTF-8 text"]], example: `if (api->version >= 2) api->ChatPrint("[MyMod] Good morning, farmer!");` },

  // ================================================================== C API: objects
  { set: "c", group: "Finding objects", name: "FindObject", since: "API v1", sig: "PL_Object* (*FindObject)(const char* path);",
    desc: "<p>Finds a <b>loaded</b> object by its full path, as written in <code>ObjectDump.txt</code> (console command <code>dump</code>).</p>",
    params: [["path", "e.g. <code>/Game/Blueprints/Main_Character/Main_Character_BP.Main_Character_BP_C</code>"]],
    returns: "the object, or <code>NULL</code> when it isn't loaded (yet).",
    example: `PL_Object* cls = api->FindObject("/Game/Blueprints/Farming/Farming_Plot.Farming_Plot_C");`, see: ["LoadObject", "Fn"] },
  { set: "c", group: "Finding objects", name: "LoadObject", since: "API v4", sig: "PL_Object* (*LoadObject)(const char* path);",
    desc: "<p>Like <code>FindObject</code>, but loads the object from the game's files when it isn't loaded yet: textures, fonts, data tables. Game thread only.</p>",
    params: [["path", "e.g. <code>/Game/Textures/Quest_Book/Quest_Book_Window.Quest_Book_Window</code>"]], returns: "the object, or <code>NULL</code> if it doesn't exist." },
  { set: "c", group: "Finding objects", name: "GetClass", since: "API v1", sig: "PL_Object* (*GetClass)(PL_Object* obj);", desc: "<p>The class of an object (itself an object you can pass to <code>GetName</code>, <code>FindFunction</code>...).</p>" },
  { set: "c", group: "Finding objects", name: "GetName", since: "API v1", sig: "int (*GetName)(PL_Object* obj, char* buf, int bufLen);",
    desc: "<p>The short name of an object, like <code>Farming_Plot_C_12</code>.</p>", returns: "the length written, <code>0</code> on failure.",
    example: `char name[128];
if (api->GetName(obj, name, sizeof name)) api->Log("MyMod", name);` },
  { set: "c", group: "Finding objects", name: "GetPathName", since: "API v1", sig: "int (*GetPathName)(PL_Object* obj, char* buf, int bufLen);",
    desc: "<p>The full path of an object, the same text <code>FindObject</code> takes.</p>", returns: "the length written, <code>0</code> on failure." },
  { set: "c", group: "Finding objects", name: "ObjectCount", since: "API v1", sig: "int32_t (*ObjectCount)(void);", desc: "<p>How many object slots exist. Use with <code>ObjectAt</code> to walk every object (slow: hundreds of thousands).</p>" },
  { set: "c", group: "Finding objects", name: "ObjectAt", since: "API v1", sig: "PL_Object* (*ObjectAt)(int32_t index);", desc: "<p>The object in slot <code>index</code>, or <code>NULL</code> for an empty slot.</p>",
    example: `// find every farm plot in the world
PL_Object* plotClass = api->FindObject("/Game/Blueprints/Farming/Farming_Plot.Farming_Plot_C");
for (int32_t i = 0; i < api->ObjectCount(); ++i) {
    PL_Object* o = api->ObjectAt(i);
    if (o && api->GetClass(o) == plotClass) { /* ... */ }
}` },

  // ================================================================== C API: creating objects
  { set: "c", group: "Creating objects", name: "ConstructObject", since: "API v5", sig: "PL_Object* (*ConstructObject)(PL_Object* cls, PL_Object* outer, const char* name);",
    desc: "<p>Creates a new object of a class (<code>NewObject</code>): for example a component to add to an actor you spawned. Game thread only.</p><p>To spawn an <i>actor</i>, use GameplayStatics <code>BeginDeferredActorSpawnFromClass</code> / <code>FinishSpawningActor</code> instead.</p>",
    params: [["cls", "the class, e.g. <code>FindObject(\"/Script/ProceduralMeshComponent.ProceduralMeshComponent\")</code>"],
             ["outer", "the owner: for a component, the actor it belongs to. <code>NULL</code> = the transient package"],
             ["name", "the object name, or <code>NULL</code> for a generated one"]],
    returns: "the new object, or <code>NULL</code> on failure.",
    example: `PL_Object* cls = api->FindObject("/Script/ProceduralMeshComponent.ProceduralMeshComponent");
PL_Object* mesh = api->ConstructObject(cls, actor, nullptr);
// make it the actor's root (RootComponent field), then:
api->RegisterComponent(mesh);`, see: ["RegisterComponent"] },
  { set: "c", group: "Creating objects", name: "RegisterComponent", since: "API v5", sig: "int (*RegisterComponent)(PL_Object* component);",
    desc: "<p>Registers a component you created with <code>ConstructObject</code> with its actor's world, so it renders, collides and ticks (<code>UActorComponent::RegisterComponent</code>). Call it once, after the actor has finished spawning. Game thread only.</p>",
    params: [["component", "an actor component whose outer is a spawned actor"]],
    returns: "<code>0</code> on success, <code>-1</code> if the component is <code>NULL</code>, you are not on the game thread, or the function wasn't found in this game build.",
    see: ["ConstructObject"] },

  // ================================================================== C API: data tables
  { set: "c", group: "Data tables", name: "AddDataTableRow", since: "API v6", sig: "void* (*AddDataTableRow)(PL_Object* table, const char* rowName);",
    desc: "<p>Adds a row to a game data table (<code>UDataTable</code>), for example a new item in <code>Inventory_Items_Data</code>. The new row is zero-filled and sized for the table's row struct; fill its fields with <code>GetPropertyInfo</code> on the row struct, and text fields with <code>WriteFString</code>. The game then treats the row like its own: shops, inventory, mail attachments. Game thread only.</p><p>If the row already exists you get the existing row, unchanged.</p>",
    params: [["table", "the table, e.g. <code>LoadObject(\"/Game/Blueprints/Data_Tables/Inventory_Items_Data.Inventory_Items_Data\")</code>"], ["rowName", "the new row's name, e.g. <code>MyMod_Lantern</code>. Prefix it with your mod's name"]],
    returns: "the row's memory, or <code>NULL</code> on failure.",
    example: `PL_Object* table = api->LoadObject("/Game/Blueprints/Data_Tables/Inventory_Items_Data.Inventory_Items_Data");
PL_Object* rowStruct = *(PL_Object**)((char*)table + 0x28);  // UDataTable::RowStruct
char* row = (char*)api->AddDataTableRow(table, "MyMod_Lantern");
PL_PropertyInfo pi;
if (row && api->GetPropertyInfo(rowStruct, "Name", &pi) == 0) api->WriteFString(row + pi.offset, "Lantern");
if (row && api->GetPropertyInfo(rowStruct, "BuyPrice", &pi) == 0) *(int*)(row + pi.offset) = 120;`, see: ["WriteFString", "GetPropertyInfo"] },

  // ================================================================== C API: fields
  { set: "c", group: "Fields (properties)", name: "GetPropertyInfo", since: "API v1", sig: "int (*GetPropertyInfo)(PL_Object* objClassOrFunction, const char* name, PL_PropertyInfo* out);",
    desc: "<p>Finds a field (property) by name on an object, class or struct, or a parameter of a function. Searches the parent classes too.</p>",
    params: [["objClassOrFunction", "where to look"], ["name", "the property name, e.g. <code>Stamina</code>"], ["out", "filled with offset, size and type"]],
    returns: "<code>0</code> and fills <code>*out</code>, or <code>-1</code> when there is no such property.",
    example: `PL_PropertyInfo info;
if (api->GetPropertyInfo(character, "Stamina", &info) == 0 && strcmp(info.type, "FloatProperty") == 0) {
    float* stamina = (float*)((char*)character + info.offset);
    *stamina = 100.0f;
}`, see: ["Field", "Prop"] },
  { set: "c", group: "Fields (properties)", name: "ReadFString", since: "API v1", sig: "int (*ReadFString)(const void* fstring, char* buf, int bufLen);", desc: "<p>Reads an Unreal <code>FString</code> (text field or parameter) as UTF-8.</p>", returns: "the length written." },
  { set: "c", group: "Fields (properties)", name: "ReadFName", since: "API v1", sig: "int (*ReadFName)(const void* fname, char* buf, int bufLen);", desc: "<p>Reads an <code>FName</code> (8 bytes: index, number) as text, for example a data table row name.</p>", returns: "the length written." },
  { set: "c", group: "Fields (properties)", name: "WriteFString", since: "API v6", sig: "int (*WriteFString)(void* fstring, const char* text);",
    desc: "<p>Sets an Unreal <code>FString</code> (a text field, a data table row field or a parameter) to UTF-8 text. The memory comes from the game's own allocator, so the game can keep the text and free it later.</p>",
    returns: "<code>0</code> on success.", see: ["ReadFString"] },
  { set: "c", group: "Fields (properties)", name: "ArrayAdd", since: "API v6", sig: "void* (*ArrayAdd)(void* tarray, int elementSize, int count);",
    desc: "<p>Appends zero-filled elements to an Unreal <code>TArray</code> (data pointer, int num, int max) and grows it with the game's allocator. Game thread only.</p>",
    params: [["tarray", "the array field or parameter"], ["elementSize", "bytes per element: 8 for an object pointer or an <code>FName</code>, 16 for an <code>FString</code>"], ["count", "how many elements to add"]],
    returns: "a pointer to the first new element, or <code>NULL</code> on failure.",
    example: `// add a dialogue option (an FString) to an array parameter
void* opt = api->ArrayAdd(options, 16, 1);
if (opt) api->WriteFString(opt, "Order a lantern");`, see: ["WriteFString", "GetHookParam"] },

  // ================================================================== C API: functions
  { set: "c", group: "Calling game functions", name: "FindFunction", since: "API v1", sig: "PL_Object* (*FindFunction)(PL_Object* objOrClass, const char* name);",
    desc: "<p>Finds a function (<code>UFunction</code>) by name on an object or class, searching the parent classes.</p>", returns: "the function, or <code>NULL</code>.", see: ["CallFunction", "Call"] },
  { set: "c", group: "Calling game functions", name: "GetParamsSize", since: "API v1", sig: "int (*GetParamsSize)(PL_Object* function);", desc: "<p>How many bytes the function's parameter block needs. Allocate that (zeroed) before <code>CallFunction</code>.</p>" },
  { set: "c", group: "Calling game functions", name: "GetParamOffset", since: "API v1", sig: "int (*GetParamOffset)(PL_Object* function, const char* paramName);",
    desc: "<p>Where a parameter (or <code>ReturnValue</code>) sits inside the parameter block.</p>", returns: "the byte offset, or <code>-1</code> when the function has no such parameter." },
  { set: "c", group: "Calling game functions", name: "CallFunction", since: "API v1", sig: "void (*CallFunction)(PL_Object* obj, PL_Object* function, void* params);",
    desc: "<p>Runs a game function on an object, with a parameter block you filled. Results (out-parameters, <code>ReturnValue</code>) are in the same block afterwards.</p>",
    example: `// SetActorHiddenInGame(true) on an actor
PL_Object* fn = api->FindFunction(actor, "SetActorHiddenInGame");
std::vector<char> p(api->GetParamsSize(fn), 0);
*(bool*)(p.data() + api->GetParamOffset(fn, "bNewHidden")) = true;
api->CallFunction(actor, fn, p.data());`, see: ["Call"] },

  // ================================================================== C API: hooks
  { set: "c", group: "Hooks & ticks", name: "PL_HookFn", since: "API v1", sig: "typedef int (*PL_HookFn)(void* user, PL_Object* self, PL_Object* function, void* params);",
    desc: "<p>Your hook callback. <code>self</code> is the object the function runs on, <code>params</code> its parameter block. In a <b>pre</b> hook return <code>1</code> to <b>skip</b> the original function, <code>0</code> to let it run. The return value of a post hook is ignored.</p>" },
  { set: "c", group: "Hooks & ticks", name: "HookFunction", since: "API v1", sig: "int (*HookFunction)(const char* functionPath, PL_HookFn pre, PL_HookFn post, void* user);",
    desc: "<p>Runs your code before and/or after every call of a game function. The hook attaches as soon as the function's Blueprint is loaded, which may be later than your init. Parameters are reliable for Blueprint functions and events (such as an <code>Interact</code> or an <code>OnClicked</code>); for native functions only when they're called through ProcessEvent. To change a Blueprint out parameter, use <code>GetHookParam</code>.</p>",
    params: [["functionPath", "<code>/Game/Path/Asset.Asset_C:Function Name</code> (spaces allowed)"], ["pre", "called before, or <code>NULL</code>"], ["post", "called after, or <code>NULL</code>"], ["user", "any pointer, passed back to your callback"]],
    returns: "<code>0</code> on success.",
    example: `static int OnSendChat(void*, PL_Object* self, PL_Object* fn, void* params) {
    g_api->Log("MyMod", "the player sent a chat message");
    return 0;  // 1 would block the message
}
// in PL_ModInit:
api->HookFunction("/Game/BPChatSystem/Blueprints/Chat_System.Chat_System_C:Send Chat Message Server",
                  OnSendChat, nullptr, nullptr);`, see: ["HookProcessEvent"] },
  { set: "c", group: "Hooks & ticks", name: "GetHookParam", since: "API v6", sig: "void* (*GetHookParam)(const char* name);",
    desc: "<p>Only inside a hook callback: where the running function's parameter <code>name</code> really lives. A Blueprint reference or out parameter (an output such as an array the function fills) is kept in the caller's variable, not in the <code>params</code> block your hook gets, so changing <code>params</code> does nothing. Read or change it through this pointer instead: in a post hook to change what a function returns, in a pre hook to change a by-reference input.</p><p>For other parameters it gives the same address as <code>params + GetParamOffset</code>.</p>",
    returns: "the parameter's address, or <code>NULL</code> outside a hook callback or when the function has no such parameter.",
    example: `// post hook on Npc_BP_C:GetNpcOptions: add an option to the list the game shows
int OnOptions(void* user, PL_Object* self, PL_Object* fn, void* params) {
    void* options = api->GetHookParam("Options");  // TArray<FString>
    if (options) api->WriteFString(api->ArrayAdd(options, 16, 1), "Order a lantern");
    return 0;
}`, see: ["HookFunction", "ArrayAdd"] },
  { set: "c", group: "Hooks & ticks", name: "HookProcessEvent", since: "API v1", sig: "int (*HookProcessEvent)(PL_HookFn pre, PL_HookFn post, void* user);",
    desc: "<p>Called for <b>every</b> ProcessEvent: BeginPlay, input events, RPCs... Thousands of times per second: keep it very fast and filter on <code>function</code> first.</p>" },
  { set: "c", group: "Hooks & ticks", name: "OnTick", since: "API v1", sig: "int (*OnTick)(PL_TickFn fn, void* user);\ntypedef void (*PL_TickFn)(void* user, float deltaSeconds);",
    desc: "<p>Calls your function about every frame on the game thread. The place for hotkeys and anything that runs all the time.</p>",
    example: `static void Tick(void*, float dt) {
    if (pl::KeyPressed(VK_F6)) g_api->ChatPrint("F6 pressed!");
}
// in PL_ModInit:
api->OnTick(Tick, nullptr);` },

  // ================================================================== C API: content
  { set: "c", group: "Content & console", name: "ReplaceTexture", since: "API v3", sig: "int (*ReplaceTexture)(const char* modName, const char* texturePath, const char* pngFile);",
    desc: "<p>Draws a PNG instead of a game texture, whenever that texture is loaded. Any PNG size. The same as a <code>ReplaceTexture</code> change in <code>content.json</code>.</p>",
    params: [["texturePath", "e.g. <code>/Game/Textures/Icons/Crops/Potato.Potato</code>"], ["pngFile", "full path of the PNG (UTF-8)"]], returns: "<code>0</code>, or <code>-1</code> if the PNG can't be read." },
  { set: "c", group: "Content & console", name: "AddConsoleCommand", since: "API v3", sig: "int (*AddConsoleCommand)(const char* modName, const char* name, const char* help, PL_CommandFn fn, void* user);\ntypedef void (*PL_CommandFn)(void* user, const char* args);",
    desc: "<p>Adds a command that players run on the CONSOLE page of PumpkinLoader.exe (<code>gold 100</code>) or in the game chat with a slash (<code>/gold 100</code>). <code>args</code> is the text after the name. Runs on the game thread.</p>", returns: "<code>0</code>, or <code>-1</code> if the name is taken.",
    example: `static void OnGold(void*, const char* args) { g_api->Log("MyMod", args); }
api->AddConsoleCommand("MyMod", "gold", "gold <amount> - gives you gold", OnGold, nullptr);` },

  // ================================================================== PLHelpers
  { set: "helpers", group: "Setup", name: "Init", sig: "void pl::Init(const PL_API* api);",
    desc: "<p>Call once in <code>PL_ModInit</code>. All other helpers use this API pointer.</p>",
    example: `#include <PumpkinLoader/PLHelpers.hpp>

extern "C" __declspec(dllexport) int PL_ModInit(const PL_API* api, const char* modDir) {
    pl::Init(api);
    pl::Logf("MyMod", "loaded from %s", modDir);
    return 0;
}`, open: true },
  { set: "helpers", group: "Setup", name: "Logf", sig: "void pl::Logf(const char* mod, const char* fmt, ...);", desc: "<p>printf-style logging: <code>pl::Logf(\"MyMod\", \"%d crops\", n)</code>.</p>" },
  { set: "helpers", group: "Setup", name: "Vec3 / Rot3", id: "Vec3", sig: "struct pl::Vec3 { float x, y, z; };\nstruct pl::Rot3 { float pitch, yaw, roll; };", desc: "<p>Unreal's <code>FVector</code> and <code>FRotator</code>. Units are centimetres: a player is about 180 tall, a farm plot 75 wide.</p>" },
  { set: "helpers", group: "Objects & fields", name: "Fn", sig: "PL_Object* pl::Fn(const char* path);", desc: "<p><code>FindObject</code> with a cache. Great for function paths like <code>/Script/Engine.Actor:K2_GetActorLocation</code>. A miss is retried next time.</p>" },
  { set: "helpers", group: "Objects & fields", name: "Field", sig: "template <class T> T* pl::Field(PL_Object* obj, const char* name);",
    desc: "<p>A typed pointer straight to a field of an object, or <code>nullptr</code>. The offset is cached per class, so this is cheap every frame.</p>",
    example: `if (float* st = pl::Field<float>(pl::LocalCharacter(), "Stamina")) *st = 100.0f;`, open: true },
  { set: "helpers", group: "Objects & fields", name: "ObjField", sig: "PL_Object* pl::ObjField(PL_Object* obj, const char* name);", desc: "<p>Reads an object-reference field (another object), or <code>nullptr</code>.</p>" },
  { set: "helpers", group: "Objects & fields", name: "GetBool / SetBool", id: "GetBool", sig: "bool pl::GetBool(PL_Object* obj, const char* name, bool def = false);\nbool pl::SetBool(PL_Object* obj, const char* name, bool value);", desc: "<p>Unreal packs bools as bits; these respect the bit mask. <code>SetBool</code> returns <code>false</code> when the field doesn't exist.</p>" },
  { set: "helpers", group: "Objects & fields", name: "Prop", sig: "const PL_PropertyInfo* pl::Prop(PL_Object* obj, const char* name);", desc: "<p>Cached <code>GetPropertyInfo</code>. <code>nullptr</code> when missing.</p>" },
  { set: "helpers", group: "Calling functions", name: "Call", sig: `struct pl::Call {
    explicit Call(PL_Object* function);
    explicit operator bool() const;          // false when the function wasn't found
    template <class T> Call& Set(const char* param, const T& value);
    template <class T> T Get(const char* param) const;
    Call& Run(PL_Object* obj);
};`, desc: "<p>Calls a game function with <b>named</b> parameters: no offsets to work out. Set the inputs, <code>Run</code> it on an object, then <code>Get</code> the results.</p>",
    example: `pl::Call getLocation(pl::Fn("/Script/Engine.Actor:K2_GetActorLocation"));
if (getLocation) {
    pl::Vec3 at = getLocation.Run(me).Get<pl::Vec3>("ReturnValue");
    pl::Logf("MyMod", "you are at %.0f %.0f %.0f", at.x, at.y, at.z);
}

pl::Call collide(pl::Fn("/Script/Engine.Actor:SetActorEnableCollision"));
collide.Set<bool>("bNewActorEnableCollision", false).Run(me);`, open: true },
  { set: "helpers", group: "The player", name: "LocalController", sig: "PL_Object* pl::LocalController();", desc: "<p>The local PlayerController, or <code>nullptr</code> before the game world exists. Cheap after the first find.</p>" },
  { set: "helpers", group: "The player", name: "LocalCharacter", sig: "PL_Object* pl::LocalCharacter();", desc: "<p>Your character (<code>Main_Character_BP_C</code>), or <code>nullptr</code> in menus and while loading. Always check it.</p>",
    example: `PL_Object* me = pl::LocalCharacter();
if (!me) return;   // main menu / loading screen` },
  { set: "helpers", group: "Keys", name: "KeyHeld", sig: "bool pl::KeyHeld(int vk);", desc: "<p>True while a key is down <b>and</b> the game window is in front. <code>vk</code> is a Windows virtual-key code (<code>VK_F5</code>, <code>'P'</code>...).</p>" },
  { set: "helpers", group: "Keys", name: "KeyPressed", sig: "bool pl::KeyPressed(int vk);", desc: "<p>True once per press. Call it every tick for every key you use.</p>", example: `void OnTick(float) { if (pl::KeyPressed(VK_F5)) ShowPosition(); }` },
  { set: "helpers", group: "Keys", name: "GameFocused", sig: "bool pl::GameFocused();", desc: "<p>True when the Pumpkin Days window is the one in front, so typing in another app doesn't trigger your hotkeys.</p>" },
  { set: "helpers", group: "Settings (.ini)", name: "IniKey", sig: "int pl::IniKey(const std::string& ini, const char* section, const char* key, int def);",
    desc: "<p>Reads a number from an .ini file (hex like <code>0x74</code> works, handy for keys).</p>",
    example: `std::string ini = std::string(modDir) + "\\\\config.ini";
int key = pl::IniKey(ini, "Keys", "ShowPosition", VK_F5);`, exLang: "cpp" },
  { set: "helpers", group: "Settings (.ini)", name: "IniFloat", sig: "float pl::IniFloat(const std::string& ini, const char* section, const char* key, float def);", desc: "<p>Reads a decimal number from an .ini file.</p>" },

  // ================================================================== Lua
  { set: "lua", group: "Globals", name: "ModName", sig: "ModName  -- string", desc: "<p>Your mod's <code>Name</code> from mod.json.</p>" },
  { set: "lua", group: "Globals", name: "ModDir", sig: "ModDir  -- string", desc: "<p>Your mod folder. <code>require(\"lib.Timer\")</code> loads <code>lib\\Timer.lua</code> from it.</p>" },
  { set: "lua", group: "Globals", name: "print", sig: "print(...)", desc: "<p>Writes to <code>PumpkinLoader.log</code> and the CONSOLE page, with your mod name in front. Values are joined with tabs.</p>", example: `print("loaded", ModName, 42)` },
  { set: "lua", group: "Globals", name: "ChatPrint (Lua)", id: "lua-ChatPrint", sig: "ChatPrint(...)", desc: "<p>Shows a line in the game chat (values joined with spaces). Needs a loaded save.</p>", example: `ChatPrint("Good morning,", "farmer!")` },
  { set: "lua", group: "Globals", name: "AddCommand", since: "API v3", sig: "AddCommand(name, help, function(args) ... end) -> boolean", desc: "<p>Adds a command that players run on the loader's CONSOLE page, or in the game chat with a slash in front (<code>/name args</code>).</p>",
    example: `AddCommand("hello", "says hello (MyMod)", function(args)
  print("Hello! You typed: " .. args)
end)`, open: true },
  { set: "lua", group: "Globals", name: "ReplaceTexture (Lua)", id: "lua-ReplaceTexture", since: "API v3", sig: "ReplaceTexture(texturePath, pngFile) -> boolean", desc: "<p>Draws a PNG instead of a game texture. A relative file is read from your mod folder.</p>", example: `ReplaceTexture("/Game/Textures/Icons/Crops/Potato.Potato", "assets/potato.png")` },
  { set: "lua", group: "Finding objects", name: "FindObject (Lua)", id: "lua-FindObject", sig: "FindObject(path) -> UObject | nil", desc: "<p>A loaded object by path (see <code>dump</code>).</p>", example: `local plotClass = FindObject("/Game/Blueprints/Farming/Farming_Plot.Farming_Plot_C")` },
  { set: "lua", group: "Finding objects", name: "FindObjects", sig: "FindObjects(className, max = 100) -> { UObject, ... }", desc: "<p>Live objects whose class has this name. Takes milliseconds, so don't call it every frame.</p>",
    example: `for _, plot in ipairs(FindObjects("Farming_Plot_C", 500)) do
  print(plot:GetName())
end` },
  { set: "lua", group: "Finding objects", name: "ObjectCount (Lua)", id: "lua-ObjectCount", sig: "ObjectCount() -> integer", desc: "<p>How many object slots exist.</p>" },
  { set: "lua", group: "Hooks & ticks", name: "HookFunction (Lua)", id: "lua-HookFunction", sig: "HookFunction(functionPath, pre, post?) -> boolean\n-- pre/post: function(self, params) ... end", desc: "<p>Runs your function before (and optionally after) every call of a game function. <code>self</code> is a UObject (or nil), <code>params</code> a Params object. A pre hook that returns <code>true</code> <b>skips</b> the original.</p>",
    example: `HookFunction("/Game/BPChatSystem/Blueprints/Chat_System.Chat_System_C:Send Chat Message Server",
  function(self, params)
    print("chat sent")
    return false   -- true would block the message
  end)`, open: true },
  { set: "lua", group: "Hooks & ticks", name: "HookProcessEvent (Lua)", id: "lua-HookProcessEvent", sig: "HookProcessEvent(pre, post?) -> boolean", desc: "<p>Every ProcessEvent call. Very busy: filter with <code>params:FunctionName()</code> first and keep it fast.</p>" },
  { set: "lua", group: "Hooks & ticks", name: "OnTick (Lua)", id: "lua-OnTick", sig: "OnTick(function(deltaSeconds) ... end) -> boolean", desc: "<p>Runs about every frame.</p>",
    example: `local t = 0
OnTick(function(dt)
  t = t + dt
  if t >= 60 then t = 0; print("another minute") end
end)` },
  { set: "lua", group: "UObject", name: "obj:IsValid", sig: "obj:IsValid() -> boolean", desc: "<p>False for an empty object.</p>" },
  { set: "lua", group: "UObject", name: "obj:GetName / GetPathName", id: "lua-GetName", sig: "obj:GetName() -> string\nobj:GetPathName() -> string", desc: "<p>Short name and full path.</p>" },
  { set: "lua", group: "UObject", name: "obj:GetClass / GetClassName", id: "lua-GetClass", sig: "obj:GetClass() -> UObject\nobj:GetClassName() -> string", desc: "<p>The object's class, or its name.</p>" },
  { set: "lua", group: "UObject", name: "obj:Get", sig: "obj:Get(propertyName) -> value", desc: "<p>Reads a field. Numbers, booleans, text (FString, FName) and objects come back as Lua values; structs (vectors, rotators...) and missing fields give <code>nil</code>.</p>", example: `local me = FindObjects("Main_Character_BP_C", 1)[1]
if me then print("stamina:", me:Get("Stamina")) end` },
  { set: "lua", group: "UObject", name: "obj:Set", sig: "obj:Set(propertyName, value)", desc: "<p>Writes a field.</p>", example: `me:Set("Stamina", 100)` },
  { set: "lua", group: "UObject", name: "obj:Call", sig: "obj:Call(functionName, { Param = value, ... }?) -> Params", desc: "<p>Calls a game function with named parameters. Read results from the returned Params.</p>",
    example: `me:Call("SetActorHiddenInGame", { bNewHidden = true })

local r = me:Call("GetDistanceTo", { OtherActor = cow })
print("the cow is " .. r:Get("ReturnValue") .. " cm away")`, open: true },
  { set: "lua", group: "Params", name: "params:Get / Set", id: "lua-params-Get", sig: "params:Get(name) -> value\nparams:Set(name, value)", desc: "<p>Read or change a parameter inside a hook (change it in a pre hook to alter what the game receives), or read <code>ReturnValue</code> after <code>obj:Call</code>.</p>" },
  { set: "lua", group: "Params", name: "params:Available", sig: "params:Available() -> boolean", desc: "<p>False when there is no parameter block (some native calls).</p>" },
  { set: "lua", group: "Params", name: "params:FunctionName", sig: "params:FunctionName() -> string", desc: "<p>The name of the function that is running: use it to filter in <code>HookProcessEvent</code>.</p>" },
];

/* extra search topics: [title, url, description] */
window.PL_TOPICS = [
  ["Install PumpkinLoader", "docs/getting-started.html#install", "Download, INSTALL, LAUNCH GAME"],
  ["Mod folder layout", "docs/getting-started.html#where-mods-live", "PumpkinLoader\\Mods\\<ModName>"],
  ["Load order", "docs/mod-json.html#load-order", "LoadOrder, which mod wins"],
  ["Footsteps action", "docs/content-mods.html#footsteps", "Surface sounds for content.json"],
  ["ReplaceTexture action", "docs/content-mods.html#replace-a-texture", "Swap a game texture for a PNG"],
  ["GameData folder", "docs/game-data.html", "Merged data tables, Mod_Profiles"],
  ["require and lib folder", "docs/lua-mods.html#split-your-code", "Several Lua files"],
  ["Build a DLL with CMake", "docs/cpp-mods.html#build-it", "MSVC x64, static runtime"],
  ["dump / ObjectDump.txt", "docs/tools.html#dump", "Find paths of objects and functions"],
  ["Settings form", "docs/settings.html", "config.ini and settings.json in the loader"],
  ["GitHub topic pumpkinloader-mod", "docs/publishing.html#get-listed", "Show up in GET MODS"],
];
