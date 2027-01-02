SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Code Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.Code_Select 'Process.Type'
-- EXEC dbo.Code_Select 'Ararm.Ararm'
-- EXEC dbo.Code_Select 'Machine.Process', 20
CREATE OR ALTER PROCEDURE [dbo].[Code_Select](
	@Keyid		varchar(50),
	@Parameter	varchar(50) = ''
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @Result varchar(8000)

	IF @Keyid = 'Ararm.Ararm'
	BEGIN
		SET @Result = (SELECT Alarm + ','
						FROM dbo.Alarm WITH(NOLOCK)
						FOR XML PATH(''))
	END
	ELSE IF @Keyid = 'WhereHouse.WhereHouse'
	BEGIN
		SET @Result = (SELECT WhereHouse + ','
						FROM dbo.WhereHouse WITH(NOLOCK)
						FOR XML PATH(''))
	END
	ELSE IF @Keyid = 'Material.Material'
	BEGIN
		SET @Result = (SELECT Material + ','
						FROM dbo.Material WITH(NOLOCK)
						WHERE Type = 'ROH'
						FOR XML PATH(''))
	END
	ELSE IF @Keyid = 'Machine.Machine'
	BEGIN
		SET @Result = (SELECT Machine + ','
						FROM dbo.Machine WITH(NOLOCK)
						FOR XML PATH(''))
	END
	ELSE IF @Keyid = 'Machine.Process'
	BEGIN
		SET @Result = (SELECT Machine + ','
						FROM dbo.Machine WITH(NOLOCK)
						WHERE Process = @Parameter
						FOR XML PATH(''))
	END	ELSE
	BEGIN
		SET @Result = (SELECT [Name] + ','
						FROM dbo.Code WITH(NOLOCK)
						WHERE KeyID = @Keyid
						FOR XML PATH(''))
	END

	SELECT LEFT(@Result, LEN(@Result)-1)

	return 0
END
GO
