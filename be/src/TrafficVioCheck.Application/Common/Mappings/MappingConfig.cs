using Mapster;

namespace TrafficVioCheck.Application.Common.Mappings;

public static class MappingConfig
{
    public static void Configure()
    {
        TypeAdapterConfig.GlobalSettings.Default
            .PreserveReference(true);
    }
}
