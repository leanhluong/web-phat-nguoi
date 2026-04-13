using FluentAssertions;
using Moq;
using TrafficVioCheck.Application.Features.TracCuu.Dtos;
using TrafficVioCheck.Application.Features.TracCuu.Queries.GetViolations;
using TrafficVioCheck.Domain.Interfaces;

namespace TrafficVioCheck.Application.Tests.Features.TracCuu;

public class GetViolationsQueryHandlerTests
{
    private readonly Mock<IViolationProvider> _providerMock = new();
    private readonly Mock<ICacheService> _cacheMock = new();
    private readonly GetViolationsQueryHandler _handler;

    public GetViolationsQueryHandlerTests()
    {
        _handler = new GetViolationsQueryHandler(_providerMock.Object, _cacheMock.Object);
    }

    [Fact]
    public async Task Handle_CacheHit_ReturnsCachedResult()
    {
        // Arrange
        var bienSo = "51A-12345";
        var cached = new ViolationResultDto(
            BienSo: bienSo,
            Violations: [],
            TotalViolations: 0,
            TotalUnpaid: 0,
            FromCache: false,
            CachedAt: null
        );

        _cacheMock.Setup(c => c.GetAsync<ViolationResultDto>($"tracuu:{bienSo}", default))
            .ReturnsAsync(cached);

        // Act
        var result = await _handler.Handle(new GetViolationsQuery(bienSo), default);

        // Assert
        result.Success.Should().BeTrue();
        result.Data!.FromCache.Should().BeTrue();
        result.Data.BienSo.Should().Be(bienSo);
        _providerMock.Verify(p => p.GetViolationsAsync(It.IsAny<string>(), default), Times.Never);
    }

    [Fact]
    public async Task Handle_CacheMiss_CallsProviderAndSetsCache()
    {
        // Arrange
        var bienSo = "51A-12345";
        var providerResult = new ViolationProviderResult(bienSo, [
            new ViolationItem("vio_001", new DateOnly(2026, 3, 10), "Vượt đèn đỏ",
                "Ngã tư Hàng Xanh", 800_000, "CA TP.HCM", "CHUA_NOP_PHAT", "QD-001/2026")
        ]);

        _cacheMock.Setup(c => c.GetAsync<ViolationResultDto>($"tracuu:{bienSo}", default))
            .ReturnsAsync((ViolationResultDto?)null);

        _providerMock.Setup(p => p.GetViolationsAsync(bienSo, default))
            .ReturnsAsync(providerResult);

        // Act
        var result = await _handler.Handle(new GetViolationsQuery(bienSo), default);

        // Assert
        result.Success.Should().BeTrue();
        result.Data!.FromCache.Should().BeFalse();
        result.Data.TotalViolations.Should().Be(1);
        result.Data.TotalUnpaid.Should().Be(1);

        _cacheMock.Verify(c => c.SetAsync(
            $"tracuu:{bienSo}",
            It.IsAny<ViolationResultDto>(),
            TimeSpan.FromHours(4),
            default), Times.Once);
    }

    [Fact]
    public async Task Handle_NormalizesPlateToUppercase()
    {
        // Arrange — biển số viết thường
        var bienSo = "51a-12345";
        var providerResult = new ViolationProviderResult("51A-12345", []);

        _cacheMock.Setup(c => c.GetAsync<ViolationResultDto>("tracuu:51A-12345", default))
            .ReturnsAsync((ViolationResultDto?)null);

        _providerMock.Setup(p => p.GetViolationsAsync("51A-12345", default))
            .ReturnsAsync(providerResult);

        // Act
        var result = await _handler.Handle(new GetViolationsQuery(bienSo), default);

        // Assert
        result.Data!.BienSo.Should().Be("51A-12345");
        _providerMock.Verify(p => p.GetViolationsAsync("51A-12345", default), Times.Once);
    }
}
